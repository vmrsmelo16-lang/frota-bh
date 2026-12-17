-- Frota BH: armazenamento em documentos (mesmo modelo da versão anterior),
-- com regras de acesso (RLS) equivalentes.

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);
alter table public.admins enable row level security;
create policy "admins: leitura própria" on public.admins for select using (user_id = auth.uid());

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.admins where user_id = auth.uid());
$$;

create table if not exists public.docs (
  path text primary key,
  coll text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
create index if not exists docs_coll_idx on public.docs(coll);
alter table public.docs enable row level security;

-- quem pode ler
create policy "docs: leitura" on public.docs for select using (
  case
    when coll = 'audit' then public.is_admin()
    when path like 'data/users/%' then split_part(path,'/',3) = auth.uid()::text
    else true
  end
);

-- quem pode escrever: admin em tudo; cada usuário no que é seu
create or replace function public.can_write(p text) returns boolean
language sql stable as $$
  select auth.uid() is not null and (
    public.is_admin()
    or (split_part(p,'/',1) in ('posts','likes','comments','profiles')
        and split_part(p,'/',2) = auth.uid()::text
        and not exists (select 1 from public.docs d where d.path = 'mod/state'
                        and d.data->'banned' ? auth.uid()::text))
    or (p like 'data/users/' || auth.uid()::text || '/%')
  );
$$;
create policy "docs: inserir" on public.docs for insert with check (public.can_write(path));
create policy "docs: alterar" on public.docs for update using (public.can_write(path)) with check (public.can_write(path));
create policy "docs: apagar" on public.docs for delete using (public.can_write(path));

alter publication supabase_realtime add table public.docs;

-- fotos: leitura pública, cada usuário envia na própria pasta
insert into storage.buckets (id, name, public) values ('fotos','fotos', true)
  on conflict (id) do nothing;
create policy "fotos: enviar na própria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "fotos: apagar próprias ou admin" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- o primeiro usuário cadastrado vira administrador
create or replace function public.first_user_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.admins) then
    insert into public.admins(user_id) values (new.id);
  end if;
  return new;
end $$;
drop trigger if exists on_auth_user_created_admin on auth.users;
create trigger on_auth_user_created_admin after insert on auth.users
  for each row execute function public.first_user_admin();
alter table public.docs replica identity full;
