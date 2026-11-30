-- Mostra o telefone do estúdio na página pública de marcação,
-- só para a cliente confirmar o horário pelo WhatsApp.
-- Não devolve ficha, nome de cliente nem chave privada.
-- Rode depois da migração inicial.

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
