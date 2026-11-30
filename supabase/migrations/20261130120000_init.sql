-- Sigila — esquema inicial
-- Cole este arquivo UMA VEZ no SQL Editor do Supabase (projeto novo).
-- Ele cria as tabelas, o cofre, o link público e as regras de RLS.
--
-- RLS (Row Level Security) é a trava do banco: mesmo com a chave anon
-- (que fica no navegador), cada profissional só vê as próprias linhas.
-- A página pública não lê a tabela direto. Ela chama funções que devolvem
-- só nome do estúdio, serviços e horários ocupados — nunca a ficha.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Perfil (1 por conta de login)
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  business_name text not null default '',
  slug text,
  profession text,
  phone text,
  booking_enabled boolean not null default true,
  onboarding_completed boolean not null default false,
  lgpd_consent_at timestamptz,
  terms_version text,
  timezone text not null default 'America/Sao_Paulo',
  work_hours jsonb not null default '{
    "mon":[{"start":"09:00","end":"18:00"}],
    "tue":[{"start":"09:00","end":"18:00"}],
    "wed":[{"start":"09:00","end":"18:00"}],
    "thu":[{"start":"09:00","end":"18:00"}],
    "fri":[{"start":"09:00","end":"18:00"}],
    "sat":[{"start":"09:00","end":"13:00"}],
    "sun":[]
  }'::jsonb,
  -- Cofre. A frase-senha NÃO tem coluna. Só o material para o navegador refazer a chave.
  kdf_salt text,
  kdf_iterations integer,
  public_key_spki text,
  encrypted_private_key text,
  private_key_iv text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_slug_format check (
    slug is null
    or (
      char_length(slug) between 3 and 40
      and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    )
  ),
  constraint profiles_slug_unique unique (slug)
);

comment on table public.profiles is
  'Profissional. A chave privada do cofre está cifrada; a frase-senha não é armazenada.';

-- ---------------------------------------------------------------------------
-- Catálogo, fichas, agenda, dinheiro
-- is_example marca linhas criadas pelo botão "Carregar exemplo".
-- ---------------------------------------------------------------------------

create table public.services (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  duration_minutes integer not null check (duration_minutes between 5 and 480),
  price_cents integer not null check (price_cents >= 0),
  material_cost_cents integer not null default 0 check (material_cost_cents >= 0),
  active boolean not null default true,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.services.price_cents is 'Preço em centavos. R$ 50,00 = 5000.';
comment on column public.services.material_cost_cents is 'Custo de material daquele procedimento, em centavos.';

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  -- Pacote AES-GCM com nome, telefone, e-mail, endereço e anamnese.
  ciphertext text not null,
  iv text not null,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.clients is
  'Ficha. O servidor só vê ciphertext. Abrir o texto exige a frase-senha no navegador.';

create table public.client_photos (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  storage_path text not null,
  iv text not null,
  meta_ciphertext text not null,
  meta_iv text not null,
  created_at timestamptz not null default now()
);

comment on table public.client_photos is
  'A foto no Storage é o arquivo já cifrado. mime e nome estão em meta_ciphertext.';

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  client_id uuid references public.clients (id) on delete set null,
  service_id uuid references public.services (id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'agendado' check (
    status in ('agendado', 'concluido', 'cancelado', 'faltou')
  ),
  price_cents integer not null check (price_cents >= 0),
  material_cost_cents integer not null default 0 check (material_cost_cents >= 0),
  contact_scheme text check (contact_scheme in ('aes', 'hybrid')),
  contact_ciphertext text,
  contact_iv text,
  contact_wrapped_key text,
  notes_ciphertext text,
  notes_iv text,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint appointments_time_order check (ends_at > starts_at)
);

comment on column public.appointments.contact_scheme is
  'aes = a profissional gravou com a chave do cofre. hybrid = a cliente cifrou com a chave pública no link.';

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  appointment_id uuid references public.appointments (id) on delete cascade,
  amount_cents integer not null check (amount_cents >= 0),
  method text check (method is null or method in ('pix', 'cartao', 'dinheiro', 'fiado')),
  status text not null default 'pendente' check (status in ('pendente', 'pago', 'cancelado')),
  gateway text not null default 'manual' check (gateway in ('manual', 'asaas', 'mercadopago')),
  gateway_ref text,
  paid_at timestamptz,
  note text,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Pago não pode continuar como fiado. Fiado é sempre pendente.
  constraint payments_fiado_pendente check (method is distinct from 'fiado' or status = 'pendente'),
  constraint payments_pago_com_metodo check (
    status <> 'pago' or method in ('pix', 'cartao', 'dinheiro')
  )
);

comment on table public.payments is
  'Um recebimento por atendimento neste MVP. Fiado pendente = conta a receber.';

create unique index payments_one_per_appointment
  on public.payments (appointment_id)
  where appointment_id is not null;

create table public.pro_labore (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  amount_cents integer not null check (amount_cents > 0),
  transferred_on date not null,
  note text,
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);

comment on table public.pro_labore is
  'Transferência do caixa do negócio para a vida pessoal. Não é custo de material.';

create table public.personal_expenses (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  description text not null check (char_length(description) between 1 and 120),
  category text not null default 'Outros',
  amount_cents integer not null check (amount_cents >= 0),
  due_on date not null,
  paid boolean not null default false,
  paid_on date,
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.personal_goals (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  month date not null,
  label text not null check (char_length(label) between 1 and 80),
  target_cents integer not null check (target_cents >= 0),
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  unique (professional_id, month, label)
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  appointment_id uuid references public.appointments (id) on delete set null,
  status text not null check (status in ('link_gerado', 'enviado', 'falhou')),
  provider text not null check (provider in ('wa_me', 'cloud_api')),
  created_at timestamptz not null default now()
);

comment on table public.reminders is
  'Rastro de que um lembrete foi pedido. O telefone da cliente não fica aqui.';

create index appointments_prof_start_idx on public.appointments (professional_id, starts_at);
create index payments_prof_status_idx on public.payments (professional_id, status);
create index clients_prof_idx on public.clients (professional_id);

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger services_updated_at before update on public.services
  for each row execute function public.set_updated_at();
create trigger clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();
create trigger appointments_updated_at before update on public.appointments
  for each row execute function public.set_updated_at();
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Cria o perfil quando a pessoa se cadastra
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, lgpd_consent_at, terms_version)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case
      when new.raw_user_meta_data ->> 'lgpd_consent' = 'true' then now()
      else null
    end,
    new.raw_user_meta_data ->> 'terms_version'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant usage on schema public to supabase_auth_admin;
    grant execute on function public.handle_new_user() to supabase_auth_admin;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Impede dois atendimentos no mesmo horário.
-- security definer: o agendamento público (anon) não tem permissão de ler
-- a tabela, mas a trava precisa enxergar os horários ocupados.
-- ---------------------------------------------------------------------------

create or replace function public.prevent_appointment_overlap()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status in ('cancelado', 'faltou') then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtext(new.professional_id::text));

  if exists (
    select 1
    from public.appointments as existing
    where existing.professional_id = new.professional_id
      and existing.id is distinct from new.id
      and existing.status in ('agendado', 'concluido')
      and tstzrange(existing.starts_at, existing.ends_at, '[)')
        && tstzrange(new.starts_at, new.ends_at, '[)')
  ) then
    raise exception 'horario_ocupado' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create trigger appointments_no_overlap
  before insert or update on public.appointments
  for each row execute function public.prevent_appointment_overlap();

-- ---------------------------------------------------------------------------
-- Link público /b/[slug]
-- ---------------------------------------------------------------------------

create or replace function public.get_public_professional(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  select jsonb_build_object(
    'id', profile.id,
    'business_name', profile.business_name,
    'profession', profile.profession,
    'slug', profile.slug,
    'timezone', profile.timezone,
    'work_hours', profile.work_hours,
    'public_key_spki', profile.public_key_spki,
    'services', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', service.id,
          'name', service.name,
          'duration_minutes', service.duration_minutes,
          'price_cents', service.price_cents
        )
        order by service.name
      )
      from public.services as service
      where service.professional_id = profile.id
        and service.active
    ), '[]'::jsonb),
    'busy', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'starts_at', appointment.starts_at,
          'ends_at', appointment.ends_at
        )
      )
      from public.appointments as appointment
      where appointment.professional_id = profile.id
        and appointment.status in ('agendado', 'concluido')
        and appointment.starts_at >= now() - interval '1 day'
        and appointment.starts_at < now() + interval '60 days'
    ), '[]'::jsonb)
  )
  into result
  from public.profiles as profile
  where profile.slug = p_slug
    and profile.booking_enabled
    and profile.onboarding_completed
    and profile.public_key_spki is not null;

  return result;
end;
$$;

create or replace function public.create_public_booking(
  p_slug text,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_contact_ciphertext text,
  p_contact_iv text,
  p_contact_wrapped_key text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  prof public.profiles%rowtype;
  svc public.services%rowtype;
  v_ends timestamptz;
  v_local timestamp;
  v_end_local timestamp;
  v_dow int;
  v_key text;
  v_hhmm text;
  v_id uuid;
begin
  if p_contact_ciphertext is null
    or p_contact_iv is null
    or p_contact_wrapped_key is null
    or char_length(p_contact_ciphertext) < 8
    or char_length(p_contact_ciphertext) > 20000
    or char_length(p_contact_iv) > 80
    or char_length(p_contact_wrapped_key) > 2000
  then
    raise exception 'contato_invalido' using errcode = 'P0001';
  end if;

  select * into prof
  from public.profiles
  where slug = p_slug
    and booking_enabled
    and onboarding_completed
    and public_key_spki is not null;

  if not found then
    raise exception 'profissional_indisponivel' using errcode = 'P0001';
  end if;

  select * into svc
  from public.services
  where id = p_service_id
    and professional_id = prof.id
    and active;

  if not found then
    raise exception 'servico_invalido' using errcode = 'P0001';
  end if;

  if p_starts_at < now() - interval '2 minutes'
    or p_starts_at > now() + interval '90 days'
  then
    raise exception 'horario_invalido' using errcode = 'P0001';
  end if;

  v_ends := p_starts_at + make_interval(mins => svc.duration_minutes);
  v_local := p_starts_at at time zone 'America/Sao_Paulo';
  v_end_local := v_ends at time zone 'America/Sao_Paulo';
  v_dow := extract(isodow from v_local)::int;
  v_key := (array['mon','tue','wed','thu','fri','sat','sun'])[v_dow];
  v_hhmm := to_char(v_local, 'HH24:MI');

  if v_end_local::date <> v_local::date
    or not exists (
      select 1
      from jsonb_array_elements(coalesce(prof.work_hours -> v_key, '[]'::jsonb)) as faixa
      where v_hhmm >= faixa ->> 'start'
        and to_char(v_end_local, 'HH24:MI') <= faixa ->> 'end'
    )
  then
    raise exception 'horario_invalido' using errcode = 'P0001';
  end if;

  insert into public.appointments (
    professional_id,
    service_id,
    starts_at,
    ends_at,
    status,
    price_cents,
    material_cost_cents,
    contact_scheme,
    contact_ciphertext,
    contact_iv,
    contact_wrapped_key
  ) values (
    prof.id,
    svc.id,
    p_starts_at,
    v_ends,
    'agendado',
    svc.price_cents,
    svc.material_cost_cents,
    'hybrid',
    p_contact_ciphertext,
    p_contact_iv,
    p_contact_wrapped_key
  )
  returning id into v_id;

  insert into public.payments (
    professional_id,
    appointment_id,
    amount_cents,
    status,
    gateway
  ) values (
    prof.id,
    v_id,
    svc.price_cents,
    'pendente',
    'manual'
  );

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Apagar a conta (LGPD). Cascade limpa o resto. Fotos saem do Storage.
-- ---------------------------------------------------------------------------

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  delete from storage.objects
  where bucket_id = 'fichas'
    and name like uid::text || '/%';

  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.get_public_professional(text) from public;
revoke all on function public.create_public_booking(text, uuid, timestamptz, text, text, text) from public;
revoke all on function public.delete_my_account() from public;
revoke all on function public.handle_new_user() from public;

grant execute on function public.get_public_professional(text) to anon, authenticated;
grant execute on function public.create_public_booking(text, uuid, timestamptz, text, text, text) to anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- auth.uid() é o id de quem está logado. (select auth.uid()) o Postgres
-- calcula uma vez por consulta, em vez de uma vez por linha.
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.clients enable row level security;
alter table public.client_photos enable row level security;
alter table public.appointments enable row level security;
alter table public.payments enable row level security;
alter table public.pro_labore enable row level security;
alter table public.personal_expenses enable row level security;
alter table public.personal_goals enable row level security;
alter table public.reminders enable row level security;

revoke all on table public.profiles from anon;
revoke all on table public.services from anon;
revoke all on table public.clients from anon;
revoke all on table public.client_photos from anon;
revoke all on table public.appointments from anon;
revoke all on table public.payments from anon;
revoke all on table public.pro_labore from anon;
revoke all on table public.personal_expenses from anon;
revoke all on table public.personal_goals from anon;
revoke all on table public.reminders from anon;

grant select, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.services to authenticated;
grant select, insert, update, delete on table public.clients to authenticated;
grant select, insert, update, delete on table public.client_photos to authenticated;
grant select, insert, update, delete on table public.appointments to authenticated;
grant select, insert, update, delete on table public.payments to authenticated;
grant select, insert, update, delete on table public.pro_labore to authenticated;
grant select, insert, update, delete on table public.personal_expenses to authenticated;
grant select, insert, update, delete on table public.personal_goals to authenticated;
grant select, insert, delete on table public.reminders to authenticated;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy services_own on public.services
  for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()));

create policy clients_own on public.clients
  for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()));

create policy client_photos_own on public.client_photos
  for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()));

create policy appointments_own on public.appointments
  for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()));

create policy payments_own on public.payments
  for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()));

create policy pro_labore_own on public.pro_labore
  for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()));

create policy personal_expenses_own on public.personal_expenses
  for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()));

create policy personal_goals_own on public.personal_goals
  for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()));

create policy reminders_own on public.reminders
  for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Storage: arquivos cifrados das fotos. O bucket não é público.
-- O primeiro pedaço do caminho tem de ser o id da profissional.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('fichas', 'fichas', false, 10485760)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit;

create policy fichas_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'fichas'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy fichas_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'fichas'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy fichas_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'fichas'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'fichas'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy fichas_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'fichas'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
