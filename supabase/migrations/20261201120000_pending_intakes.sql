-- Autocadastro da cliente (cadastro pendente).
-- Rode no SQL Editor do Supabase, depois das migrações anteriores.
-- Pode rodar de novo: a tabela e o índice ficam se já existirem, e as políticas são recriadas iguais.
--
-- A cliente não tem a frase-senha do cofre, então este texto NÃO entra cifrado.
-- A função grava uma fila. O RLS só deixa a profissional dona ler e apagar.
-- No app, ela cifra no navegador (AES-GCM, a mesma chave de sempre) e apaga a linha.
-- Anon não tem select, insert nem delete nesta tabela.

create table if not exists public.pending_intakes (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  phone text not null default '',
  notes text not null default '',
  anamnesis jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '14 days'),
  constraint pending_intakes_name_len check (char_length(name) between 2 and 80),
  constraint pending_intakes_phone_len check (char_length(phone) <= 40),
  constraint pending_intakes_notes_len check (char_length(notes) <= 2000)
);

comment on table public.pending_intakes is
  'Ficha preenchida pela cliente, ainda em texto. Só a dona lê. Ela cifra no cofre e apaga esta linha. Expira em 14 dias.';

create index if not exists pending_intakes_owner_created
  on public.pending_intakes (professional_id, created_at desc);

alter table public.pending_intakes enable row level security;

revoke all on table public.pending_intakes from anon, authenticated;
grant select, delete on table public.pending_intakes to authenticated;

drop policy if exists pending_intakes_select_own on public.pending_intakes;
create policy pending_intakes_select_own on public.pending_intakes
  for select to authenticated
  using (professional_id = (select auth.uid()));

drop policy if exists pending_intakes_delete_own on public.pending_intakes;
create policy pending_intakes_delete_own on public.pending_intakes
  for delete to authenticated
  using (professional_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- A página pública só precisa do nome do estúdio. Não devolve ficha nem chave.
-- ---------------------------------------------------------------------------

create or replace function public.get_public_intake_studio(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  select jsonb_build_object(
    'business_name', profile.business_name,
    'profession', profile.profession,
    'slug', profile.slug
  )
  into result
  from public.profiles as profile
  where profile.slug = p_slug
    and profile.onboarding_completed;

  return result;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grava o cadastro já limpo. Ignora campo extra (não há e-mail nesta fila).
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
  v_yes text;
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'cadastro_invalido' using errcode = 'P0001';
  end if;

  if octet_length(p_payload::text) > 12000 then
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

  v_yes := v_anamnesis ->> 'alergias';
  if v_yes is distinct from 'sim' then
    v_anamnesis := v_anamnesis || jsonb_build_object('alergiasQual', '');
  end if;
  if (v_anamnesis ->> 'procedimentosAnteriores') is distinct from 'sim' then
    v_anamnesis := v_anamnesis || jsonb_build_object('procedimentosQual', '');
  end if;

  insert into public.pending_intakes (professional_id, name, phone, notes, anamnesis)
  values (prof_id, v_name, v_phone, v_notes, v_anamnesis)
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.get_public_intake_studio(text) from public;
revoke all on function public.submit_public_intake(text, jsonb) from public;

grant execute on function public.get_public_intake_studio(text) to anon, authenticated;
grant execute on function public.submit_public_intake(text, jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
