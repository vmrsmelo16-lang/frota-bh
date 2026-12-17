-- Último sinal conhecido de cada ônibus (gravado pela função onibus-ao-vivo a cada leitura da PBH)
create table if not exists public.bus_lastseen (
  prefix text primary key,
  lat double precision not null,
  lon double precision not null,
  vel integer,
  nl text,
  hr text,            -- horário do GPS informado pela PBH (hora de Brasília, sem fuso)
  seen_at timestamptz not null default now()
);
alter table public.bus_lastseen enable row level security;
drop policy if exists "leitura publica" on public.bus_lastseen;
create policy "leitura publica" on public.bus_lastseen for select using (true);
grant select on public.bus_lastseen to anon, authenticated;
grant all on public.bus_lastseen to service_role;
