-- Bloco 3 — checkout no atendimento, faltas e lembrete de retoque.
-- Idempotente. Não apaga atendimento, serviço nem caixa já gravados.
-- Não preenche dias_retoque em serviço que já existe.
-- Rode no SQL Editor depois de 20261203160000_anamnese_servico.sql.

-- ---------------------------------------------------------------------------
-- Serviço: dias até o convite de retoque. Null = sem lembrete.
-- ---------------------------------------------------------------------------

alter table public.services
  add column if not exists dias_retoque integer;

do $$
begin
  if exists (
    select 1
    from pg_constraint
    where conname = 'services_dias_retoque_range'
      and conrelid = 'public.services'::regclass
  ) then
    alter table public.services drop constraint services_dias_retoque_range;
  end if;
end $$;

alter table public.services
  add constraint services_dias_retoque_range
  check (dias_retoque is null or (dias_retoque between 1 and 365));

comment on column public.services.dias_retoque is
  'Dias depois do atendimento concluído para lembrar o retoque. Null não gera convite.';

-- ---------------------------------------------------------------------------
-- Atendimento: trava de checkout. Null = ainda não recebido.
-- ---------------------------------------------------------------------------

alter table public.appointments
  add column if not exists checked_out_at timestamptz;

comment on column public.appointments.checked_out_at is
  'Preenchido uma vez, na função checkout_appointment. Impede lançar o caixa de novo.';

-- O índice único de um pagamento por atendimento impede o parcial (pago + fiado).
-- O placeholder pendente sem método continua único.
drop index if exists public.payments_one_per_appointment;

create unique index if not exists payments_one_open_placeholder
  on public.payments (appointment_id)
  where appointment_id is not null
    and status = 'pendente'
    and method is null;

-- ---------------------------------------------------------------------------
-- Bloqueio da reserva online. Só o hash do telefone. A página pública não lê a tabela.
-- ---------------------------------------------------------------------------

create table if not exists public.booking_blocks (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  phone_hash text not null,
  created_at timestamptz not null default now(),
  constraint booking_blocks_hash check (phone_hash ~ '^[0-9a-f]{64}$'),
  constraint booking_blocks_unique unique (professional_id, phone_hash)
);

comment on table public.booking_blocks is
  'Hash SHA-256 do WhatsApp. A cliente bloqueada ainda é marcada na agenda. O link público pede WhatsApp, sem dizer que há bloqueio.';

create table if not exists public.retouch_nudges (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  status text not null check (status in ('enviado', 'dispensado')),
  created_at timestamptz not null default now(),
  constraint retouch_nudges_unique unique (professional_id, appointment_id)
);

comment on table public.retouch_nudges is
  'Convite de retoque já enviado ou dispensado. Não guarda nome nem telefone.';

alter table public.booking_blocks enable row level security;
alter table public.retouch_nudges enable row level security;

revoke all on table public.booking_blocks from anon, authenticated;
revoke all on table public.retouch_nudges from anon, authenticated;

grant select, insert, delete on table public.booking_blocks to authenticated;
grant select, insert, update, delete on table public.retouch_nudges to authenticated;

drop policy if exists booking_blocks_own on public.booking_blocks;
create policy booking_blocks_own on public.booking_blocks
  for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()));

drop policy if exists retouch_nudges_own on public.retouch_nudges;
create policy retouch_nudges_own on public.retouch_nudges
  for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Checkout atômico: some as linhas, troca o placeholder e marca concluído.
-- Caixa do negócio (payments). Não mexe em despesa pessoal nem pró-labore.
-- ---------------------------------------------------------------------------

create or replace function public.checkout_appointment(
  p_appointment_id uuid,
  p_lines jsonb
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  appt public.appointments%rowtype;
  line jsonb;
  n int;
  amount int;
  v_method text;
  line_status text;
  pago_count int := 0;
  fiado_count int := 0;
  amount_text text;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  if jsonb_typeof(p_lines) is distinct from 'array' then
    raise exception 'checkout_invalido' using errcode = 'P0001';
  end if;

  n := jsonb_array_length(p_lines);
  if n < 1 or n > 2 then
    raise exception 'checkout_invalido' using errcode = 'P0001';
  end if;

  select * into appt
  from public.appointments
  where id = p_appointment_id
    and professional_id = uid
  for update;

  if not found then
    raise exception 'atendimento_invalido' using errcode = 'P0001';
  end if;

  if appt.status not in ('agendado', 'confirmado', 'concluido') then
    raise exception 'status_invalido' using errcode = 'P0001';
  end if;

  if appt.checked_out_at is not null then
    raise exception 'ja_recebido' using errcode = 'P0001';
  end if;

  if exists (
    select 1
    from public.payments
    where appointment_id = appt.id
      and status <> 'cancelado'
      and not (status = 'pendente' and method is null)
  ) then
    raise exception 'ja_recebido' using errcode = 'P0001';
  end if;

  for i in 0 .. n - 1 loop
    line := p_lines -> i;
    amount_text := line ->> 'amount_cents';
    v_method := line ->> 'method';
    line_status := line ->> 'status';

    if amount_text is null or amount_text !~ '^[0-9]+$' then
      raise exception 'checkout_invalido' using errcode = 'P0001';
    end if;
    amount := amount_text::int;
    if amount < 0 or amount > 100000000 then
      raise exception 'checkout_invalido' using errcode = 'P0001';
    end if;
    if v_method not in ('pix', 'cartao', 'dinheiro', 'fiado')
      or line_status not in ('pago', 'pendente')
    then
      raise exception 'checkout_invalido' using errcode = 'P0001';
    end if;
    if v_method = 'fiado' and (line_status <> 'pendente' or amount <= 0) then
      raise exception 'checkout_invalido' using errcode = 'P0001';
    end if;
    if line_status = 'pago' and v_method not in ('pix', 'cartao', 'dinheiro') then
      raise exception 'checkout_invalido' using errcode = 'P0001';
    end if;
    if line_status = 'pendente' and v_method <> 'fiado' then
      raise exception 'checkout_invalido' using errcode = 'P0001';
    end if;
    if line_status = 'pago' then
      pago_count := pago_count + 1;
    else
      fiado_count := fiado_count + 1;
    end if;
  end loop;

  if n = 2 and (pago_count <> 1 or fiado_count <> 1) then
    raise exception 'checkout_invalido' using errcode = 'P0001';
  end if;
  if n = 1 and pago_count + fiado_count <> 1 then
    raise exception 'checkout_invalido' using errcode = 'P0001';
  end if;

  delete from public.payments
  where appointment_id = appt.id
    and professional_id = uid
    and status = 'pendente'
    and method is null;

  insert into public.payments (
    professional_id,
    appointment_id,
    amount_cents,
    method,
    status,
    gateway,
    paid_at,
    note,
    is_example
  )
  select
    uid,
    appt.id,
    (elem ->> 'amount_cents')::int,
    elem ->> 'method',
    elem ->> 'status',
    'manual',
    case when elem ->> 'status' = 'pago' then now() else null end,
    nullif(left(coalesce(elem ->> 'note', ''), 160), ''),
    appt.is_example
  from jsonb_array_elements(p_lines) as elem;

  update public.appointments
  set status = 'concluido',
      checked_out_at = now()
  where id = appt.id
    and professional_id = uid;
end;
$$;

create or replace function public.mark_appointment_no_show(p_appointment_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  appt public.appointments%rowtype;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select * into appt
  from public.appointments
  where id = p_appointment_id
    and professional_id = uid
  for update;

  if not found then
    raise exception 'atendimento_invalido' using errcode = 'P0001';
  end if;

  if appt.checked_out_at is not null then
    raise exception 'ja_recebido' using errcode = 'P0001';
  end if;

  if appt.status not in ('agendado', 'confirmado') then
    raise exception 'status_invalido' using errcode = 'P0001';
  end if;

  if exists (
    select 1
    from public.payments
    where appointment_id = appt.id
      and status <> 'cancelado'
      and not (status = 'pendente' and method is null)
  ) then
    raise exception 'ja_recebido' using errcode = 'P0001';
  end if;

  update public.appointments
  set status = 'faltou'
  where id = appt.id
    and professional_id = uid;

  update public.payments
  set status = 'cancelado'
  where appointment_id = appt.id
    and professional_id = uid
    and status = 'pendente';
end;
$$;

-- A página pública pergunta só sim/não. Não devolve a lista de hashes.
create or replace function public.public_booking_open(p_slug text, p_phone_hash text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  prof_id uuid;
begin
  if p_phone_hash is null or p_phone_hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  select id into prof_id
  from public.profiles
  where slug = p_slug
    and booking_enabled
    and onboarding_completed;

  if prof_id is null then
    return true;
  end if;

  return not exists (
    select 1
    from public.booking_blocks
    where professional_id = prof_id
      and phone_hash = lower(p_phone_hash)
  );
end;
$$;

-- Confere o hash e só então chama a reserva que já existe.
-- create_public_booking_v2 continua no banco para não quebrar uma aba antiga.
create or replace function public.create_public_booking_v3(
  p_slug text,
  p_starts_at timestamptz,
  p_items jsonb,
  p_contact_ciphertext text,
  p_contact_iv text,
  p_contact_wrapped_key text,
  p_phone_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  prof_id uuid;
begin
  if p_phone_hash is null or p_phone_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'contato_invalido' using errcode = 'P0001';
  end if;

  select id into prof_id
  from public.profiles
  where slug = p_slug
    and booking_enabled
    and onboarding_completed;

  if prof_id is null then
    raise exception 'profissional_indisponivel' using errcode = 'P0001';
  end if;

  if exists (
    select 1
    from public.booking_blocks
    where professional_id = prof_id
      and phone_hash = lower(p_phone_hash)
  ) then
    raise exception 'reserva_pelo_whatsapp' using errcode = 'P0001';
  end if;

  return public.create_public_booking_v2(
    p_slug,
    p_starts_at,
    p_items,
    p_contact_ciphertext,
    p_contact_iv,
    p_contact_wrapped_key
  );
end;
$$;

revoke all on function public.checkout_appointment(uuid, jsonb) from public;
revoke all on function public.mark_appointment_no_show(uuid) from public;
revoke all on function public.public_booking_open(text, text) from public;
revoke all on function public.create_public_booking_v3(text, timestamptz, jsonb, text, text, text, text) from public;

grant execute on function public.checkout_appointment(uuid, jsonb) to authenticated;
grant execute on function public.mark_appointment_no_show(uuid) to authenticated;
grant execute on function public.public_booking_open(text, text) to anon, authenticated;
grant execute on function public.create_public_booking_v3(text, timestamptz, jsonb, text, text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
