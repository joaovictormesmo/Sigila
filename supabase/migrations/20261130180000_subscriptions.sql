-- Assinatura e teste do Pro.
-- A duração abaixo precisa bater com TRIAL_DAYS em src/lib/plans/config.ts.
-- Quem já tem conta também ganha o teste a partir de agora.

create table public.subscriptions (
  professional_id uuid primary key references public.profiles (id) on delete cascade,
  plan text not null default 'gratis' check (plan in ('gratis', 'pro', 'studio')),
  billing text not null default 'mensal' check (billing in ('mensal', 'anual')),
  status text not null default 'trial' check (status in ('trial', 'ativo', 'gratis')),
  trial_started_at timestamptz,
  trial_ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.subscriptions is
  'Plano efetivo. status ativo ignora o teste. status trial vira Grátis quando trial_ends_at passa. O cliente não pode se promover: só leitura.';

create trigger subscriptions_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

create or replace function public.ensure_my_subscription(p_trial_days integer)
returns public.subscriptions
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  days integer := least(greatest(coalesce(p_trial_days, 14), 1), 90);
  row public.subscriptions;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  insert into public.subscriptions (
    professional_id, plan, billing, status, trial_started_at, trial_ends_at
  ) values (
    uid, 'gratis', 'mensal', 'trial', now(), now() + make_interval(days => days)
  )
  on conflict (professional_id) do nothing;

  select * into row from public.subscriptions where professional_id = uid;
  return row;
end;
$$;

revoke all on function public.ensure_my_subscription(integer) from public;
grant execute on function public.ensure_my_subscription(integer) to authenticated;

create or replace function public.grant_trial_on_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.subscriptions (
    professional_id, plan, billing, status, trial_started_at, trial_ends_at
  ) values (
    new.id, 'gratis', 'mensal', 'trial', now(), now() + interval '14 days'
  )
  on conflict (professional_id) do nothing;
  return new;
end;
$$;

create trigger profiles_grant_trial
  after insert on public.profiles
  for each row execute function public.grant_trial_on_profile();

revoke all on function public.grant_trial_on_profile() from public;

insert into public.subscriptions (
  professional_id, plan, billing, status, trial_started_at, trial_ends_at
)
select id, 'gratis', 'mensal', 'trial', now(), now() + interval '14 days'
from public.profiles
on conflict (professional_id) do nothing;

alter table public.subscriptions enable row level security;
revoke all on table public.subscriptions from anon;
grant select on table public.subscriptions to authenticated;

create policy subscriptions_select_own on public.subscriptions
  for select to authenticated
  using (professional_id = (select auth.uid()));
