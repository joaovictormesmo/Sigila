-- Avisos de reserva por e-mail.
-- Idempotente. Cole no SQL Editor se o projeto já existe.
-- O primeiro nome fica numa coluna curta para o cancelamento e a remarcação,
-- que chegam depois, pelo link, sem o ciphertext aberto.
-- Telefone, nome completo, observação e anamnese continuam cifrados.

alter table public.profiles
  add column if not exists notify_booking_email boolean not null default true;

alter table public.profiles
  add column if not exists notification_email text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_notification_email_check'
  ) then
    alter table public.profiles
      add constraint profiles_notification_email_check
      check (
        notification_email is null
        or (
          char_length(notification_email) between 3 and 320
          and notification_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
        )
      );
  end if;
end $$;

comment on column public.profiles.notify_booking_email is
  'Ligado: avisa por e-mail quando a cliente agenda, cancela ou remarca pelo link.';

comment on column public.profiles.notification_email is
  'Destino opcional do aviso. Vazio usa o e-mail da conta (auth.users).';

alter table public.appointments
  add column if not exists client_given_name text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'appointments_client_given_name_check'
  ) then
    alter table public.appointments
      add constraint appointments_client_given_name_check
      check (
        client_given_name is null
        or char_length(client_given_name) between 2 and 40
      );
  end if;
end $$;

comment on column public.appointments.client_given_name is
  'Só o primeiro nome, para o aviso. Não entra nas funções públicas. O contato segue no ciphertext.';

-- Espelha clientGivenName em src/lib/booking/given-name.ts.
create or replace function public.booking_given_name(p_raw text)
returns text
language plpgsql
immutable
as $$
declare
  token text;
begin
  token := btrim(regexp_replace(coalesce(p_raw, ''), '\s+', ' ', 'g'));
  token := split_part(token, ' ', 1);
  if char_length(token) < 2 or char_length(token) > 40 then
    return null;
  end if;
  if token !~ '^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ''’-]{1,39}$' then
    return null;
  end if;
  return token;
end;
$$;

revoke all on function public.booking_given_name(text) from public, anon, authenticated;
-- create_public_booking_v4 roda como dono e chama esta função.
grant execute on function public.booking_given_name(text) to postgres;

create or replace function public.create_public_booking_v4(
  p_slug text,
  p_starts_at timestamptz,
  p_items jsonb,
  p_contact_ciphertext text,
  p_contact_iv text,
  p_contact_wrapped_key text,
  p_phone_hash text,
  p_given_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  created jsonb;
  appt_id uuid;
begin
  created := public.create_public_booking_v3(
    p_slug,
    p_starts_at,
    p_items,
    p_contact_ciphertext,
    p_contact_iv,
    p_contact_wrapped_key,
    p_phone_hash
  );
  appt_id := (created ->> 'id')::uuid;
  update public.appointments
  set client_given_name = public.booking_given_name(left(coalesce(p_given_name, ''), 80))
  where id = appt_id;
  return created;
end;
$$;

revoke all on function public.create_public_booking_v4(text, timestamptz, jsonb, text, text, text, text, text) from public;
grant execute on function public.create_public_booking_v4(text, timestamptz, jsonb, text, text, text, text, text) to anon, authenticated;

-- Uma linha por mudança. O insert repetido (23505) segura o segundo envio.
create table if not exists public.booking_email_notices (
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  kind text not null check (kind in ('criada', 'cancelada', 'remarcada')),
  slot_key text not null default '',
  created_at timestamptz not null default now(),
  primary key (appointment_id, kind, slot_key)
);

comment on table public.booking_email_notices is
  'Evita mandar o mesmo aviso duas vezes. Não guarda e-mail, telefone nem nome.';

alter table public.booking_email_notices enable row level security;
revoke all on table public.booking_email_notices from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant select, insert on table public.booking_email_notices to service_role;
  end if;
end $$;

notify pgrst, 'reload schema';
