-- Exclusão da conta. Idempotente.
-- Rode no SQL Editor depois das migrações anteriores.
--
-- O botão em Ajustes não usa mais delete_my_account. Essa função faz
-- DELETE em auth.users, e no Supabase hospedado o papel postgres não
-- consegue apagar essa tabela: a Auth Admin API (service role) é quem apaga
-- o login. As tabelas públicas já caem em cascata a partir de profiles,
-- inclusive notify_booking_email, notification_email, client_given_name
-- e booking_email_notices (esta última cai com o atendimento).
--
-- Este arquivo só tira as fotos do caminho. Sem isso, uma linha em
-- storage.objects com dono apontando para auth.users (sem ON DELETE CASCADE)
-- impede a exclusão do login.

create or replace function public.purge_user_storage(target uuid)
returns void
language plpgsql
security definer
set search_path = public, storage
as $$
begin
  if target is null then
    raise exception 'usuario_invalido' using errcode = 'P0001';
  end if;

  -- Só o servidor, com a service role, pode apagar arquivo de uma conta.
  if coalesce(auth.role(), '') is distinct from 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  -- O id é UUID: não tem % nem _, então o LIKE não abre outro prefixo.
  delete from storage.objects
  where bucket_id = 'fichas'
    and (
      name = target::text
      or name like target::text || '/%'
    );

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'storage'
      and table_name = 'objects'
      and column_name = 'owner'
  ) then
    execute $sql$
      delete from storage.objects
      where bucket_id = 'fichas'
        and owner = $1
    $sql$
    using target;
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'storage'
      and table_name = 'objects'
      and column_name = 'owner_id'
  ) then
    execute $sql$
      delete from storage.objects
      where bucket_id = 'fichas'
        and owner_id = $1
    $sql$
    using target::text;
  end if;
end;
$$;

comment on function public.purge_user_storage(uuid) is
  'Apaga as fotos do bucket fichas de uma conta. Só a service role executa. O login sai pela Auth Admin API.';

revoke all on function public.purge_user_storage(uuid) from public;
revoke all on function public.purge_user_storage(uuid) from anon;
revoke all on function public.purge_user_storage(uuid) from authenticated;
grant execute on function public.purge_user_storage(uuid) to service_role;

-- Se a foto ainda referencia auth.users sem cascade, o delete do login falha
-- mesmo depois de apagar o prefixo. Recria a FK com ON DELETE CASCADE.
do $$
declare
  rec record;
  colname text;
begin
  for rec in
    select con.conname, con.conrelid, con.conkey
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    join pg_class ref on ref.oid = con.confrelid
    join pg_namespace refn on refn.oid = ref.relnamespace
    where nsp.nspname = 'storage'
      and rel.relname = 'objects'
      and refn.nspname = 'auth'
      and ref.relname = 'users'
      and con.contype = 'f'
      and con.confdeltype is distinct from 'c'
      and array_length(con.conkey, 1) = 1
  loop
    select att.attname into colname
    from pg_attribute att
    where att.attrelid = rec.conrelid
      and att.attnum = rec.conkey[1]
      and not att.attisdropped;

    if colname is null then
      continue;
    end if;

    execute format('alter table storage.objects drop constraint %I', rec.conname);
    execute format(
      'alter table storage.objects add constraint %I foreign key (%I) references auth.users (id) on delete cascade',
      rec.conname,
      colname
    );
  end loop;
exception
  when others then
    raise notice 'FK de storage.objects não alterada: %', sqlerrm;
end $$;

notify pgrst, 'reload schema';
