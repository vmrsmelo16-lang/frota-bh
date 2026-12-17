-- Expõe as tabelas à API (as regras RLS continuam valendo linha a linha).
grant select on public.docs to anon, authenticated;
grant insert, update, delete on public.docs to authenticated;
grant select on public.admins to authenticated;
grant all on public.docs, public.admins to service_role;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.can_write(text) to authenticated;
