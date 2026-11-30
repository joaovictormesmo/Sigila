-- Lista de espera do Pro e do Studio.
-- Rode este arquivo UMA VEZ no SQL Editor do Supabase, depois da migração inicial.
--
-- A tabela não tem leitura pública. O site só chama join_waitlist, que insere
-- o e-mail e não devolve a lista. Quem lê a tabela é você, no painel do Supabase.

create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  plan text not null check (plan in ('pro', 'studio')),
  source text not null default 'precos',
  created_at timestamptz not null default now(),
  constraint waitlist_email_format check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint waitlist_email_plan unique (email, plan)
);

comment on table public.waitlist is
  'E-mails de quem quer o Pro ou o Studio quando a cobrança existir. Sem leitura pública.';

alter table public.waitlist enable row level security;

revoke all on table public.waitlist from public, anon, authenticated;

create or replace function public.join_waitlist(
  p_email text,
  p_plan text,
  p_source text default 'precos'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_email text := lower(btrim(coalesce(p_email, '')));
  clean_source text := left(coalesce(nullif(btrim(p_source), ''), 'precos'), 40);
begin
  if p_plan not in ('pro', 'studio') then
    raise exception 'plano_invalido' using errcode = 'P0001';
  end if;
  if clean_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or char_length(clean_email) > 160 then
    raise exception 'email_invalido' using errcode = 'P0001';
  end if;

  insert into public.waitlist (email, plan, source)
  values (clean_email, p_plan, clean_source)
  on conflict (email, plan) do nothing;
end;
$$;

revoke all on function public.join_waitlist(text, text, text) from public;
grant execute on function public.join_waitlist(text, text, text) to anon, authenticated;
