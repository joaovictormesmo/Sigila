-- Anamnese ligada ao serviço, assinatura pendente e teste de contato.
-- Rode no SQL Editor, depois de 20261203120000_smart_booking.sql.
-- Pode rodar de novo: coluna nova só nasce se ainda não existir, e as funções são substituídas.
-- Preço, nome, duração, categoria e respiro de serviço já cadastrado não mudam.
-- Na primeira vez em que as colunas nascem, o padrão entra só pelo nome
-- (micropigmentação, nanopigmentação, micro labial, ou henna no nome).
-- Se a profissional mudar o interruptor depois, rodar de novo não desfaz.

do $$
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'services'
      and column_name = 'exige_anamnese'
  ) then
    alter table public.services
      add column exige_anamnese boolean not null default false,
      add column validade_anamnese_meses integer,
      add column recomenda_teste_contato boolean not null default false;

    alter table public.services
      add constraint services_validade_anamnese_meses_check
      check (
        validade_anamnese_meses is null
        or validade_anamnese_meses between 1 and 36
      );

    update public.services
    set
      exige_anamnese = true,
      validade_anamnese_meses = 12,
      recomenda_teste_contato = true
    where regexp_replace(
      translate(
        lower(btrim(name)),
        'áàâãäéèêëíìîïóòôõöúùûüçñ',
        'aaaaaeeeeiiiiooooouuuucn'
      ),
      '\s+',
      ' ',
      'g'
    ) in ('micropigmentacao', 'nanopigmentacao', 'micro labial');

    update public.services
    set recomenda_teste_contato = true
    where regexp_replace(
      translate(
        lower(btrim(name)),
        'áàâãäéèêëíìîïóòôõöúùûüçñ',
        'aaaaaeeeeiiiiooooouuuucn'
      ),
      '\s+',
      ' ',
      'g'
    ) like '%henna%'
      and recomenda_teste_contato = false;
  end if;
end $$;

comment on column public.services.exige_anamnese is
  'O link público pede a ficha depois da reserva. Não bloqueia o horário.';
comment on column public.services.validade_anamnese_meses is
  'Meses em que a ficha assinada vale. Nulo = a cada visita.';
comment on column public.services.recomenda_teste_contato is
  'Aviso no passo 3. Não bloqueia a reserva. O resultado do teste fica só no cofre.';

-- ---------------------------------------------------------------------------
-- Assinatura na fila do autocadastro. Texto temporário, visível só para a dona.
-- Ao guardar no cofre, o app cifra e apaga a linha.
-- ---------------------------------------------------------------------------

alter table public.pending_intakes
  add column if not exists signature jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'pending_intakes_signature_size'
  ) then
    alter table public.pending_intakes
      add constraint pending_intakes_signature_size
      check (signature is null or octet_length(signature::text) <= 24000);
  end if;
end $$;

comment on column public.pending_intakes.signature is
  'Traço SVG, nome e horário. Some quando a profissional guarda no cofre.';

-- ---------------------------------------------------------------------------
-- O link público passa a enxergar os três interruptores. Nada de ficha.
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
          'exige_anamnese', service.exige_anamnese,
          'validade_anamnese_meses', service.validade_anamnese_meses,
          'recomenda_teste_contato', service.recomenda_teste_contato,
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
-- Autocadastro com assinatura. Campo extra é ignorado. A fila continua em texto
-- só até a profissional cifrar e apagar.
-- ---------------------------------------------------------------------------

create or replace function public.submit_public_intake(p_slug text, p_payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  prof_id uuid;
  v_name text;
  v_phone text;
  v_notes text;
  v_digits text;
  v_anamnesis jsonb;
  v_id uuid;
  v_signature jsonb;
  v_signer text;
  v_signed_at text;
  v_path text;
  v_width integer;
  v_height integer;
  v_service text;
  v_clean jsonb;
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'cadastro_invalido' using errcode = 'P0001';
  end if;

  if octet_length(p_payload::text) > 48000 then
    raise exception 'cadastro_invalido' using errcode = 'P0001';
  end if;

  if coalesce(p_payload ->> 'lgpd', '') is distinct from 'true'
    or coalesce(p_payload #>> '{anamnesis,consentimento}', '') is distinct from 'true'
  then
    raise exception 'consentimento_obrigatorio' using errcode = 'P0001';
  end if;

  v_name := btrim(coalesce(p_payload ->> 'name', ''));
  v_phone := btrim(coalesce(p_payload ->> 'phone', ''));
  v_notes := btrim(coalesce(p_payload ->> 'notes', ''));
  v_digits := regexp_replace(v_phone, '\D', '', 'g');

  if char_length(v_name) < 2
    or char_length(v_name) > 80
    or char_length(v_phone) > 40
    or char_length(v_digits) < 8
    or char_length(v_digits) > 15
    or char_length(v_notes) > 2000
  then
    raise exception 'cadastro_invalido' using errcode = 'P0001';
  end if;

  if jsonb_typeof(p_payload -> 'signature') is distinct from 'object' then
    raise exception 'assinatura_invalida' using errcode = 'P0001';
  end if;

  v_signature := p_payload -> 'signature';
  v_signer := regexp_replace(btrim(coalesce(v_signature ->> 'signerName', '')), '\s+', ' ', 'g');
  v_signed_at := btrim(coalesce(v_signature ->> 'signedAt', ''));
  v_path := btrim(coalesce(v_signature ->> 'path', ''));

  begin
    v_width := (v_signature ->> 'width')::integer;
    v_height := (v_signature ->> 'height')::integer;
  exception
    when others then
      raise exception 'assinatura_invalida' using errcode = 'P0001';
  end;

  if char_length(v_signer) < 2
    or char_length(v_signer) > 80
    or lower(v_signer) is distinct from lower(regexp_replace(v_name, '\s+', ' ', 'g'))
    or char_length(v_signed_at) < 19
    or char_length(v_signed_at) > 40
    or v_signed_at !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}'
    or v_path !~ '^(M[0-9]{1,4} [0-9]{1,4}(L[0-9]{1,4} [0-9]{1,4})+)+$'
    or char_length(v_path) > 12000
    or v_width is null
    or v_height is null
    or v_width < 1
    or v_height < 1
    or v_width > 4000
    or v_height > 4000
  then
    raise exception 'assinatura_invalida' using errcode = 'P0001';
  end if;

  v_service := btrim(coalesce(p_payload ->> 'serviceSlug', ''));
  if v_service <> '' and v_service !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    v_service := '';
  end if;

  v_clean := jsonb_build_object(
    'signerName', v_signer,
    'signedAt', v_signed_at,
    'path', v_path,
    'width', v_width,
    'height', v_height
  );
  if v_service <> '' then
    v_clean := v_clean || jsonb_build_object('serviceSlug', left(v_service, 60));
  end if;

  select profile.id into prof_id
  from public.profiles as profile
  where profile.slug = p_slug
    and profile.onboarding_completed;

  if not found then
    raise exception 'estudio_indisponivel' using errcode = 'P0001';
  end if;

  delete from public.pending_intakes
  where professional_id = prof_id
    and expires_at < now();

  if (select count(*) from public.pending_intakes where professional_id = prof_id) >= 40 then
    raise exception 'muitos_cadastros' using errcode = 'P0001';
  end if;

  v_anamnesis := jsonb_build_object(
    'alergias', case when p_payload #>> '{anamnesis,alergias}' in ('sim', 'nao') then p_payload #>> '{anamnesis,alergias}' else '' end,
    'alergiasQual', left(btrim(coalesce(p_payload #>> '{anamnesis,alergiasQual}', '')), 80),
    'gestante', case when p_payload #>> '{anamnesis,gestante}' in ('sim', 'nao') then p_payload #>> '{anamnesis,gestante}' else '' end,
    'diabetes', case when p_payload #>> '{anamnesis,diabetes}' in ('sim', 'nao') then p_payload #>> '{anamnesis,diabetes}' else '' end,
    'hipertensao', case when p_payload #>> '{anamnesis,hipertensao}' in ('sim', 'nao') then p_payload #>> '{anamnesis,hipertensao}' else '' end,
    'cicatrizacao', case when p_payload #>> '{anamnesis,cicatrizacao}' in ('sim', 'nao') then p_payload #>> '{anamnesis,cicatrizacao}' else '' end,
    'anticoagulantes', case when p_payload #>> '{anamnesis,anticoagulantes}' in ('sim', 'nao') then p_payload #>> '{anamnesis,anticoagulantes}' else '' end,
    'herpes', case when p_payload #>> '{anamnesis,herpes}' in ('sim', 'nao') then p_payload #>> '{anamnesis,herpes}' else '' end,
    'peleSensivel', case when p_payload #>> '{anamnesis,peleSensivel}' in ('sim', 'nao') then p_payload #>> '{anamnesis,peleSensivel}' else '' end,
    'procedimentosAnteriores', case when p_payload #>> '{anamnesis,procedimentosAnteriores}' in ('sim', 'nao') then p_payload #>> '{anamnesis,procedimentosAnteriores}' else '' end,
    'procedimentosQual', left(btrim(coalesce(p_payload #>> '{anamnesis,procedimentosQual}', '')), 80),
    'tipoPele', case
      when p_payload #>> '{anamnesis,tipoPele}' in ('oleosa', 'seca', 'mista', 'normal')
      then p_payload #>> '{anamnesis,tipoPele}'
      else ''
    end,
    'consentimento', true
  );

  if (v_anamnesis ->> 'alergias') is distinct from 'sim' then
    v_anamnesis := v_anamnesis || jsonb_build_object('alergiasQual', '');
  end if;
  if (v_anamnesis ->> 'procedimentosAnteriores') is distinct from 'sim' then
    v_anamnesis := v_anamnesis || jsonb_build_object('procedimentosQual', '');
  end if;

  insert into public.pending_intakes (professional_id, name, phone, notes, anamnesis, signature)
  values (prof_id, v_name, v_phone, v_notes, v_anamnesis, v_clean)
  returning id into v_id;

  return v_id;
end;
$$;

notify pgrst, 'reload schema';
