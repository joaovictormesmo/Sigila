-- Cardápio com categoria, opção, extra e respiro, mais a janela de reserva.
-- Rode no SQL Editor do Supabase, depois das migrações anteriores.
-- Pode rodar de novo: as colunas e tabelas usam "se não existir" e as funções são substituídas.
--
-- Não mexe em preço, nome ou duração de serviço já cadastrado.
-- O respiro bloqueia a agenda e não entra na duração que a cliente vê.
-- Anon continua sem select nas tabelas. A página pública só recebe o que estas funções devolvem.
-- O token de remarcar/cancelar fica só como hash. A frase-senha do cofre não entra aqui.

-- No Supabase o pgcrypto já está em extensions. Num Postgres vazio, este create
-- cai em public. As funções que chamam digest olham os dois schemas.
create schema if not exists extensions;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Perfil: janela, prazo e textos que a cliente lê no link
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'booking_min_notice_minutes'
  ) then
    alter table public.profiles
      add column booking_min_notice_minutes integer not null default 120
      constraint profiles_booking_min_notice_check check (booking_min_notice_minutes in (120, 240, 720, 1440));
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'booking_horizon_days'
  ) then
    alter table public.profiles
      add column booking_horizon_days integer not null default 30
      constraint profiles_booking_horizon_check check (booking_horizon_days in (15, 30, 60, 90));
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'booking_change_deadline_hours'
  ) then
    alter table public.profiles
      add column booking_change_deadline_hours integer not null default 24
      constraint profiles_booking_change_deadline_check check (booking_change_deadline_hours in (12, 24));
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'cancellation_policy'
  ) then
    alter table public.profiles
      add column cancellation_policy text not null default $policy$Você pode remarcar ou cancelar pelo link até o prazo combinado antes do horário. Depois disso, fale comigo no WhatsApp. Falta sem aviso pode pedir um sinal na próxima marcação.$policy$
      constraint profiles_cancellation_policy_len check (char_length(cancellation_policy) <= 2000);
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'booking_important_notes'
  ) then
    alter table public.profiles
      add column booking_important_notes text not null default $notes$Chegue 10 minutos antes. Evite ácidos e outros procedimentos na região 48 horas antes. Se tiver alergia ou estiver grávida, me avise no WhatsApp.$notes$
      constraint profiles_booking_important_notes_len check (char_length(booking_important_notes) <= 1500);
  end if;
end $$;

comment on column public.profiles.booking_min_notice_minutes is
  'Antecedência mínima, em minutos, para a cliente marcar pelo link.';
comment on column public.profiles.booking_horizon_days is
  'Até quantos dias no futuro a cliente pode marcar.';
comment on column public.profiles.booking_change_deadline_hours is
  'Até quantas horas antes a cliente ainda remarca ou cancela sozinha.';
comment on column public.profiles.booking_important_notes is
  'Texto "Importante saber" do link público. Não é ficha de cliente.';

-- ---------------------------------------------------------------------------
-- Serviço: categoria, ordem, respiro e link direto
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'services' and column_name = 'category'
  ) then
    alter table public.services
      add column category text not null default 'Outros'
      constraint services_category_len check (char_length(category) between 1 and 40);
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'services' and column_name = 'sort_order'
  ) then
    alter table public.services
      add column sort_order integer not null default 0;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'services' and column_name = 'buffer_minutes'
  ) then
    alter table public.services
      add column buffer_minutes integer not null default 0
      constraint services_buffer_minutes_check check (buffer_minutes in (0, 10, 15, 20, 30));
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'services' and column_name = 'public_slug'
  ) then
    alter table public.services
      add column public_slug text
      constraint services_public_slug_format check (
        public_slug is null
        or (
          char_length(public_slug) between 2 and 60
          and public_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
        )
      );
  end if;
end $$;

comment on column public.services.buffer_minutes is
  'Minutos bloqueados depois do atendimento. A cliente não vê esse tempo.';
comment on column public.services.public_slug is
  'Trecho do link direto /b/estudio?servico=este-slug. Único por profissional.';

create unique index if not exists services_public_slug_per_pro
  on public.services (professional_id, public_slug)
  where public_slug is not null;

-- ---------------------------------------------------------------------------
-- Opções e extras. Some com o serviço. A profissional só vê os dela.
-- ---------------------------------------------------------------------------

create table if not exists public.service_variants (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  name text not null,
  price_cents integer not null,
  duration_minutes integer not null,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_variants_name_len check (char_length(name) between 1 and 80),
  constraint service_variants_price check (price_cents >= 0),
  constraint service_variants_duration check (duration_minutes between 5 and 480)
);

create table if not exists public.service_addons (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  name text not null,
  price_cents integer not null,
  extra_minutes integer not null,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_addons_name_len check (char_length(name) between 1 and 80),
  constraint service_addons_price check (price_cents >= 0),
  constraint service_addons_extra check (extra_minutes between 0 and 180)
);

create index if not exists service_variants_service_idx
  on public.service_variants (service_id, sort_order);
create index if not exists service_addons_service_idx
  on public.service_addons (service_id, sort_order);

drop trigger if exists service_variants_updated_at on public.service_variants;
create trigger service_variants_updated_at before update on public.service_variants
  for each row execute function public.set_updated_at();

drop trigger if exists service_addons_updated_at on public.service_addons;
create trigger service_addons_updated_at before update on public.service_addons
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Atendimento: respiro, hash do link da cliente e os itens escolhidos
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'appointments' and column_name = 'buffer_minutes'
  ) then
    alter table public.appointments
      add column buffer_minutes integer not null default 0
      constraint appointments_buffer_minutes_check check (buffer_minutes between 0 and 180);
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'appointments' and column_name = 'manage_token_hash'
  ) then
    alter table public.appointments
      add column manage_token_hash text
      constraint appointments_manage_token_hash_len check (
        manage_token_hash is null or char_length(manage_token_hash) = 64
      );
  end if;
end $$;

comment on column public.appointments.buffer_minutes is
  'Respiro gravado no horário. ends_at continua sendo o fim visível.';
comment on column public.appointments.manage_token_hash is
  'SHA-256 do token que a cliente usa para remarcar ou cancelar. O token em claro não fica aqui.';

create unique index if not exists appointments_manage_token_hash_uidx
  on public.appointments (manage_token_hash)
  where manage_token_hash is not null;

create table if not exists public.appointment_items (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  variant_id uuid references public.service_variants (id) on delete set null,
  addon_id uuid references public.service_addons (id) on delete set null,
  kind text not null,
  name text not null,
  price_cents integer not null,
  duration_minutes integer not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint appointment_items_kind check (kind in ('service', 'addon')),
  constraint appointment_items_name_len check (char_length(name) between 1 and 160),
  constraint appointment_items_price check (price_cents >= 0),
  constraint appointment_items_duration check (duration_minutes between 0 and 600),
  constraint appointment_items_shape check (
    (kind = 'service' and addon_id is null)
    or (kind = 'addon' and variant_id is null and addon_id is not null)
  )
);

create index if not exists appointment_items_appointment_idx
  on public.appointment_items (appointment_id, sort_order);

comment on table public.appointment_items is
  'O que foi marcado naquele horário, com nome e preço congelados. Não guarda ficha.';

-- ---------------------------------------------------------------------------
-- Conflito de horário considera o respiro. Cancelado e falta não ocupam.
-- ---------------------------------------------------------------------------

create or replace function public.prevent_appointment_overlap()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_new_end timestamptz;
begin
  if new.status in ('cancelado', 'faltou') then
    return new;
  end if;

  v_new_end := new.ends_at + make_interval(mins => greatest(coalesce(new.buffer_minutes, 0), 0));

  perform pg_advisory_xact_lock(hashtext(new.professional_id::text));

  if exists (
    select 1
    from public.appointments as existing
    where existing.professional_id = new.professional_id
      and existing.id is distinct from new.id
      and existing.status in ('agendado', 'concluido')
      and tstzrange(
        existing.starts_at,
        existing.ends_at + make_interval(mins => greatest(coalesce(existing.buffer_minutes, 0), 0)),
        '[)'
      ) && tstzrange(new.starts_at, v_new_end, '[)')
  ) then
    raise exception 'horario_ocupado' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS. Anon não lê estas tabelas. A página pública passa pelas funções.
-- ---------------------------------------------------------------------------

alter table public.service_variants enable row level security;
alter table public.service_addons enable row level security;
alter table public.appointment_items enable row level security;

revoke all on table public.service_variants from anon, authenticated;
revoke all on table public.service_addons from anon, authenticated;
revoke all on table public.appointment_items from anon, authenticated;

grant select, insert, update, delete on table public.service_variants to authenticated;
grant select, insert, update, delete on table public.service_addons to authenticated;
grant select, insert, update, delete on table public.appointment_items to authenticated;

drop policy if exists service_variants_own on public.service_variants;
create policy service_variants_own on public.service_variants
  for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()));

drop policy if exists service_addons_own on public.service_addons;
create policy service_addons_own on public.service_addons
  for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()));

drop policy if exists appointment_items_own on public.appointment_items;
create policy appointment_items_own on public.appointment_items
  for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Link público. Devolve cardápio e horários ocupados (já com o respiro).
-- Não devolve ficha, custo de material nem chave privada.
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
    'phone', profile.phone,
    'slug', profile.slug,
    'timezone', profile.timezone,
    'work_hours', profile.work_hours,
    'public_key_spki', profile.public_key_spki,
    'booking_min_notice_minutes', profile.booking_min_notice_minutes,
    'booking_horizon_days', profile.booking_horizon_days,
    'booking_change_deadline_hours', profile.booking_change_deadline_hours,
    'cancellation_policy', profile.cancellation_policy,
    'important_notes', profile.booking_important_notes,
    'services', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', service.id,
          'name', service.name,
          'duration_minutes', service.duration_minutes,
          'price_cents', service.price_cents,
          'category', service.category,
          'sort_order', service.sort_order,
          'buffer_minutes', service.buffer_minutes,
          'public_slug', service.public_slug,
          'variants', coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'id', variant.id,
                'name', variant.name,
                'price_cents', variant.price_cents,
                'duration_minutes', variant.duration_minutes,
                'sort_order', variant.sort_order
              )
              order by variant.sort_order, variant.name
            )
            from public.service_variants as variant
            where variant.service_id = service.id
              and variant.active
          ), '[]'::jsonb),
          'addons', coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'id', addon.id,
                'name', addon.name,
                'price_cents', addon.price_cents,
                'extra_minutes', addon.extra_minutes,
                'sort_order', addon.sort_order
              )
              order by addon.sort_order, addon.name
            )
            from public.service_addons as addon
            where addon.service_id = service.id
              and addon.active
          ), '[]'::jsonb)
        )
        order by service.sort_order, service.name
      )
      from public.services as service
      where service.professional_id = profile.id
        and service.active
    ), '[]'::jsonb),
    'busy', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'starts_at', appointment.starts_at,
          'ends_at', appointment.ends_at + make_interval(mins => greatest(appointment.buffer_minutes, 0))
        )
      )
      from public.appointments as appointment
      where appointment.professional_id = profile.id
        and appointment.status in ('agendado', 'concluido')
        and appointment.starts_at >= now() - interval '1 day'
        and appointment.starts_at < now() + make_interval(days => profile.booking_horizon_days + 1)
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

-- ---------------------------------------------------------------------------
-- Reserva de um serviço só. Mantida para não quebrar chamada antiga.
-- A janela e o respiro valem aqui também.
-- ---------------------------------------------------------------------------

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
  v_tz text;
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

  if exists (
    select 1 from public.service_variants as variant
    where variant.service_id = svc.id and variant.active
  ) then
    raise exception 'servico_invalido' using errcode = 'P0001';
  end if;

  if p_starts_at < now() + make_interval(mins => prof.booking_min_notice_minutes)
    or p_starts_at > now() + make_interval(days => prof.booking_horizon_days)
  then
    raise exception 'fora_da_janela' using errcode = 'P0001';
  end if;

  v_tz := coalesce(nullif(prof.timezone, ''), 'America/Sao_Paulo');
  v_ends := p_starts_at + make_interval(mins => svc.duration_minutes);
  v_local := p_starts_at at time zone v_tz;
  v_end_local := v_ends at time zone v_tz;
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
    buffer_minutes,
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
    svc.buffer_minutes,
    'hybrid',
    p_contact_ciphertext,
    p_contact_iv,
    p_contact_wrapped_key
  )
  returning id into v_id;

  insert into public.appointment_items (
    professional_id,
    appointment_id,
    service_id,
    kind,
    name,
    price_cents,
    duration_minutes,
    sort_order
  ) values (
    prof.id,
    v_id,
    svc.id,
    'service',
    svc.name,
    svc.price_cents,
    svc.duration_minutes,
    0
  );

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
-- Reserva com vários serviços, opção e extras.
-- Preço e duração saem do banco, não do que o navegador mandou.
-- Devolve o id e o token (uma vez). O banco guarda só o hash.
-- ---------------------------------------------------------------------------

create or replace function public.create_public_booking_v2(
  p_slug text,
  p_starts_at timestamptz,
  p_items jsonb,
  p_contact_ciphertext text,
  p_contact_iv text,
  p_contact_wrapped_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  prof public.profiles%rowtype;
  item jsonb;
  addon_item jsonb;
  svc public.services%rowtype;
  variant public.service_variants%rowtype;
  addon public.service_addons%rowtype;
  v_lines jsonb := '[]'::jsonb;
  v_seen_services uuid[] := array[]::uuid[];
  v_seen_addons uuid[] := array[]::uuid[];
  v_service_id uuid;
  v_variant_id uuid;
  v_addon_id uuid;
  v_active_variants int;
  v_price int := 0;
  v_minutes int := 0;
  v_material int := 0;
  v_buffer int := 0;
  v_primary uuid;
  v_label text;
  v_line_price int;
  v_line_minutes int;
  v_sort int := 0;
  v_ends timestamptz;
  v_local timestamp;
  v_end_local timestamp;
  v_dow int;
  v_key text;
  v_hhmm text;
  v_tz text;
  v_id uuid;
  v_token text;
  v_hash text;
  line jsonb;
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

  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 6
  then
    raise exception 'servico_invalido' using errcode = 'P0001';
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

  for item in select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(item) is distinct from 'object'
      or coalesce(item ->> 'service_id', '') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    then
      raise exception 'servico_invalido' using errcode = 'P0001';
    end if;

    v_service_id := (item ->> 'service_id')::uuid;
    if v_service_id = any (v_seen_services) then
      raise exception 'servico_invalido' using errcode = 'P0001';
    end if;
    v_seen_services := array_append(v_seen_services, v_service_id);

    select * into svc
    from public.services
    where id = v_service_id
      and professional_id = prof.id
      and active;

    if not found then
      raise exception 'servico_invalido' using errcode = 'P0001';
    end if;

    if v_primary is null then
      v_primary := svc.id;
    end if;

    select count(*) into v_active_variants
    from public.service_variants as variant_row
    where variant_row.service_id = svc.id
      and variant_row.active;

    v_variant_id := null;
    if nullif(item ->> 'variant_id', '') is not null then
      if (item ->> 'variant_id') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
        raise exception 'servico_invalido' using errcode = 'P0001';
      end if;
      v_variant_id := (item ->> 'variant_id')::uuid;
    end if;

    if v_active_variants > 0 then
      if v_variant_id is null then
        raise exception 'servico_invalido' using errcode = 'P0001';
      end if;
      select * into variant
      from public.service_variants
      where id = v_variant_id
        and service_id = svc.id
        and professional_id = prof.id
        and active;
      if not found then
        raise exception 'servico_invalido' using errcode = 'P0001';
      end if;
      v_line_price := variant.price_cents;
      v_line_minutes := variant.duration_minutes;
      v_label := svc.name || ' · ' || variant.name;
    else
      if v_variant_id is not null then
        raise exception 'servico_invalido' using errcode = 'P0001';
      end if;
      v_line_price := svc.price_cents;
      v_line_minutes := svc.duration_minutes;
      v_label := svc.name;
    end if;

    v_price := v_price + v_line_price;
    v_minutes := v_minutes + v_line_minutes;
    v_material := v_material + svc.material_cost_cents;
    v_buffer := greatest(v_buffer, svc.buffer_minutes);

    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'kind', 'service',
      'service_id', svc.id,
      'variant_id', v_variant_id,
      'addon_id', null,
      'name', v_label,
      'price_cents', v_line_price,
      'duration_minutes', v_line_minutes,
      'sort_order', v_sort
    ));
    v_sort := v_sort + 1;

    if item ? 'addon_ids' and jsonb_typeof(item -> 'addon_ids') is distinct from 'array' then
      raise exception 'servico_invalido' using errcode = 'P0001';
    end if;
    if coalesce(jsonb_array_length(coalesce(item -> 'addon_ids', '[]'::jsonb)), 0) > 8 then
      raise exception 'servico_invalido' using errcode = 'P0001';
    end if;

    for addon_item in select value from jsonb_array_elements(coalesce(item -> 'addon_ids', '[]'::jsonb))
    loop
      if jsonb_typeof(addon_item) is distinct from 'string'
        or addon_item #>> '{}' !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
      then
        raise exception 'servico_invalido' using errcode = 'P0001';
      end if;
      v_addon_id := (addon_item #>> '{}')::uuid;
      if v_addon_id = any (v_seen_addons) then
        raise exception 'servico_invalido' using errcode = 'P0001';
      end if;
      v_seen_addons := array_append(v_seen_addons, v_addon_id);

      select * into addon
      from public.service_addons
      where id = v_addon_id
        and service_id = svc.id
        and professional_id = prof.id
        and active;

      if not found then
        raise exception 'servico_invalido' using errcode = 'P0001';
      end if;

      v_price := v_price + addon.price_cents;
      v_minutes := v_minutes + addon.extra_minutes;
      v_lines := v_lines || jsonb_build_array(jsonb_build_object(
        'kind', 'addon',
        'service_id', svc.id,
        'variant_id', null,
        'addon_id', addon.id,
        'name', addon.name,
        'price_cents', addon.price_cents,
        'duration_minutes', addon.extra_minutes,
        'sort_order', v_sort
      ));
      v_sort := v_sort + 1;
    end loop;
  end loop;

  if v_minutes < 5 or v_minutes > 720 or v_primary is null then
    raise exception 'servico_invalido' using errcode = 'P0001';
  end if;

  if p_starts_at < now() + make_interval(mins => prof.booking_min_notice_minutes)
    or p_starts_at > now() + make_interval(days => prof.booking_horizon_days)
  then
    raise exception 'fora_da_janela' using errcode = 'P0001';
  end if;

  v_tz := coalesce(nullif(prof.timezone, ''), 'America/Sao_Paulo');
  v_ends := p_starts_at + make_interval(mins => v_minutes);
  v_local := p_starts_at at time zone v_tz;
  v_end_local := v_ends at time zone v_tz;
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

  v_token := encode(gen_random_bytes(24), 'hex');
  v_hash := encode(digest(v_token, 'sha256'), 'hex');

  insert into public.appointments (
    professional_id,
    service_id,
    starts_at,
    ends_at,
    status,
    price_cents,
    material_cost_cents,
    buffer_minutes,
    manage_token_hash,
    contact_scheme,
    contact_ciphertext,
    contact_iv,
    contact_wrapped_key
  ) values (
    prof.id,
    v_primary,
    p_starts_at,
    v_ends,
    'agendado',
    v_price,
    v_material,
    v_buffer,
    v_hash,
    'hybrid',
    p_contact_ciphertext,
    p_contact_iv,
    p_contact_wrapped_key
  )
  returning id into v_id;

  for line in select value from jsonb_array_elements(v_lines)
  loop
    insert into public.appointment_items (
      professional_id,
      appointment_id,
      service_id,
      variant_id,
      addon_id,
      kind,
      name,
      price_cents,
      duration_minutes,
      sort_order
    ) values (
      prof.id,
      v_id,
      (line ->> 'service_id')::uuid,
      nullif(line ->> 'variant_id', '')::uuid,
      nullif(line ->> 'addon_id', '')::uuid,
      line ->> 'kind',
      line ->> 'name',
      (line ->> 'price_cents')::int,
      (line ->> 'duration_minutes')::int,
      (line ->> 'sort_order')::int
    );
  end loop;

  insert into public.payments (
    professional_id,
    appointment_id,
    amount_cents,
    status,
    gateway
  ) values (
    prof.id,
    v_id,
    v_price,
    'pendente',
    'manual'
  );

  return jsonb_build_object('id', v_id, 'manage_token', v_token);
end;
$$;

-- ---------------------------------------------------------------------------
-- A cliente consulta, remarca ou cancela com o token. Sem ficha e sem contato.
-- ---------------------------------------------------------------------------

create or replace function public.get_public_booking_manage(p_slug text, p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  appt public.appointments;
  prof public.profiles;
  v_minutes int;
begin
  if p_token is null or char_length(p_token) < 20 or char_length(p_token) > 128 then
    return null;
  end if;

  -- Um record não pode dividir o INTO com outro alvo. A junção acha o horário;
  -- o perfil vem na consulta seguinte, com o mesmo id.
  select appt_row.*
  into appt
  from public.appointments as appt_row
  join public.profiles as prof_row on prof_row.id = appt_row.professional_id
  where appt_row.manage_token_hash = encode(digest(p_token, 'sha256'), 'hex')
    and prof_row.slug = p_slug;

  if not found then
    return null;
  end if;

  select *
  into prof
  from public.profiles
  where id = appt.professional_id;

  v_minutes := greatest(1, round(extract(epoch from (appt.ends_at - appt.starts_at)) / 60.0)::int);

  return jsonb_build_object(
    'business_name', prof.business_name,
    'phone', prof.phone,
    'slug', prof.slug,
    'timezone', prof.timezone,
    'work_hours', prof.work_hours,
    'starts_at', appt.starts_at,
    'ends_at', appt.ends_at,
    'buffer_minutes', appt.buffer_minutes,
    'duration_minutes', v_minutes,
    'price_cents', appt.price_cents,
    'status', appt.status,
    'can_change', appt.status = 'agendado'
      and now() <= appt.starts_at - make_interval(hours => prof.booking_change_deadline_hours),
    'change_deadline_hours', prof.booking_change_deadline_hours,
    'booking_min_notice_minutes', prof.booking_min_notice_minutes,
    'booking_horizon_days', prof.booking_horizon_days,
    'cancellation_policy', prof.cancellation_policy,
    'important_notes', prof.booking_important_notes,
    'lines', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'name', item.name,
          'kind', item.kind,
          'price_cents', item.price_cents,
          'duration_minutes', item.duration_minutes
        )
        order by item.sort_order
      )
      from public.appointment_items as item
      where item.appointment_id = appt.id
    ), jsonb_build_array(jsonb_build_object(
      'name', coalesce((select service.name from public.services as service where service.id = appt.service_id), 'Atendimento'),
      'kind', 'service',
      'price_cents', appt.price_cents,
      'duration_minutes', v_minutes
    ))),
    'busy', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'starts_at', other.starts_at,
          'ends_at', other.ends_at + make_interval(mins => greatest(other.buffer_minutes, 0))
        )
      )
      from public.appointments as other
      where other.professional_id = prof.id
        and other.id <> appt.id
        and other.status in ('agendado', 'concluido')
        and other.starts_at >= now() - interval '1 day'
        and other.starts_at < now() + make_interval(days => prof.booking_horizon_days + 1)
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.cancel_public_booking(p_slug text, p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  appt public.appointments;
  prof public.profiles;
begin
  if p_token is null or char_length(p_token) < 20 or char_length(p_token) > 128 then
    raise exception 'reserva_indisponivel' using errcode = 'P0001';
  end if;

  -- Um record não pode dividir o INTO com outro alvo. A junção acha o horário;
  -- o perfil vem na consulta seguinte, com o mesmo id.
  select appt_row.*
  into appt
  from public.appointments as appt_row
  join public.profiles as prof_row on prof_row.id = appt_row.professional_id
  where appt_row.manage_token_hash = encode(digest(p_token, 'sha256'), 'hex')
    and prof_row.slug = p_slug;

  if not found then
    raise exception 'reserva_indisponivel' using errcode = 'P0001';
  end if;

  select *
  into prof
  from public.profiles
  where id = appt.professional_id;

  if appt.status <> 'agendado'
    or now() > appt.starts_at - make_interval(hours => prof.booking_change_deadline_hours)
  then
    raise exception 'prazo_encerrado' using errcode = 'P0001';
  end if;

  update public.appointments
  set status = 'cancelado'
  where id = appt.id;

  update public.payments
  set status = 'cancelado'
  where appointment_id = appt.id
    and status = 'pendente';

  return jsonb_build_object('status', 'cancelado');
end;
$$;

create or replace function public.reschedule_public_booking(
  p_slug text,
  p_token text,
  p_starts_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  appt public.appointments;
  prof public.profiles;
  v_minutes int;
  v_ends timestamptz;
  v_local timestamp;
  v_end_local timestamp;
  v_dow int;
  v_key text;
  v_hhmm text;
  v_tz text;
begin
  if p_token is null or char_length(p_token) < 20 or char_length(p_token) > 128 then
    raise exception 'reserva_indisponivel' using errcode = 'P0001';
  end if;

  -- Um record não pode dividir o INTO com outro alvo. A junção acha o horário;
  -- o perfil vem na consulta seguinte, com o mesmo id.
  select appt_row.*
  into appt
  from public.appointments as appt_row
  join public.profiles as prof_row on prof_row.id = appt_row.professional_id
  where appt_row.manage_token_hash = encode(digest(p_token, 'sha256'), 'hex')
    and prof_row.slug = p_slug;

  if not found then
    raise exception 'reserva_indisponivel' using errcode = 'P0001';
  end if;

  select *
  into prof
  from public.profiles
  where id = appt.professional_id;

  if appt.status <> 'agendado'
    or now() > appt.starts_at - make_interval(hours => prof.booking_change_deadline_hours)
  then
    raise exception 'prazo_encerrado' using errcode = 'P0001';
  end if;

  if p_starts_at < now() + make_interval(mins => prof.booking_min_notice_minutes)
    or p_starts_at > now() + make_interval(days => prof.booking_horizon_days)
  then
    raise exception 'fora_da_janela' using errcode = 'P0001';
  end if;

  v_minutes := greatest(5, round(extract(epoch from (appt.ends_at - appt.starts_at)) / 60.0)::int);
  v_tz := coalesce(nullif(prof.timezone, ''), 'America/Sao_Paulo');
  v_ends := p_starts_at + make_interval(mins => v_minutes);
  v_local := p_starts_at at time zone v_tz;
  v_end_local := v_ends at time zone v_tz;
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

  update public.appointments
  set starts_at = p_starts_at,
      ends_at = v_ends
  where id = appt.id;

  return jsonb_build_object('starts_at', p_starts_at, 'ends_at', v_ends);
end;
$$;

revoke all on function public.create_public_booking_v2(text, timestamptz, jsonb, text, text, text) from public, anon, authenticated;
revoke all on function public.get_public_booking_manage(text, text) from public, anon, authenticated;
revoke all on function public.cancel_public_booking(text, text) from public, anon, authenticated;
revoke all on function public.reschedule_public_booking(text, text, timestamptz) from public, anon, authenticated;

-- lookup só é usada pelas outras funções. Anon não chama direto.
grant execute on function public.create_public_booking_v2(text, timestamptz, jsonb, text, text, text) to anon, authenticated;
grant execute on function public.get_public_booking_manage(text, text) to anon, authenticated;
grant execute on function public.cancel_public_booking(text, text) to anon, authenticated;
grant execute on function public.reschedule_public_booking(text, text, timestamptz) to anon, authenticated;

notify pgrst, 'reload schema';
