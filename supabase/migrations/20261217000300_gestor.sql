-- Portal do gestor: listar contas e dar/remover acesso de gestor (somente gestores).
create or replace function public.list_users()
returns table(id uuid, email text, created_at timestamptz, last_sign_in_at timestamptz, confirmed boolean, is_admin boolean)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'apenas gestores'; end if;
  return query select u.id, u.email::text, u.created_at, u.last_sign_in_at, (u.email_confirmed_at is not null),
    exists(select 1 from public.admins a where a.user_id = u.id)
  from auth.users u order by u.created_at;
end $$;

create or replace function public.set_admin(target uuid, make boolean)
returns void language plpgsql security definer set search_path = public, auth as $$
declare k text := 'audit/'||to_char(now() at time zone 'America/Sao_Paulo','YYYY-MM'); em text;
begin
  if not public.is_admin() then raise exception 'apenas gestores'; end if;
  if target = auth.uid() and not make then raise exception 'você não pode remover o seu próprio acesso'; end if;
  if make then insert into public.admins(user_id) values (target) on conflict do nothing;
  else delete from public.admins where user_id = target; end if;
  select email into em from auth.users where id = target;
  insert into public.docs(path, coll, data) values (k,'audit','{"entries":[]}'::jsonb) on conflict (path) do nothing;
  update public.docs set data = jsonb_set(data,'{entries}', coalesce(data->'entries','[]'::jsonb) || jsonb_build_array(jsonb_build_object(
    'at', to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),'who',auth.uid(),
    'what', case when make then 'Deu acesso de gestor a ' else 'Removeu acesso de gestor de ' end || coalesce(em, target::text)))), updated_at = now()
    where path = k;
end $$;

revoke execute on function public.list_users() from public, anon;
revoke execute on function public.set_admin(uuid, boolean) from public, anon;
grant execute on function public.list_users() to authenticated;
grant execute on function public.set_admin(uuid, boolean) to authenticated;
