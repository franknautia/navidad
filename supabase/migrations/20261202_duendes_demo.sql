-- Esquema de la demo Duendes USIL (ya aplicado al proyecto Supabase "navidad").
create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  size int not null default 5 check (size between 1 and 5),
  scene text not null default 'arbol',
  variant int not null default 1 check (variant between 1 and 3),
  status text not null default 'open' check (status in ('setup','open','playing','done')),
  play_started_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  slot int not null check (slot between 0 and 4),
  name text not null check (char_length(name) between 1 and 14),
  face_path text,
  mouth_line real check (mouth_line between 0 and 1),
  status text not null default 'joined' check (status in ('joined','ready')),
  created_at timestamptz not null default now(),
  unique (room_id, slot)
);
create index participants_room_idx on public.participants(room_id);

-- Tokens de sesión de cada celular: solo accesibles desde el servidor.
create table public.participant_tokens (
  participant_id uuid primary key references public.participants(id) on delete cascade,
  token_hash text not null
);

alter table public.rooms enable row level security;
alter table public.participants enable row level security;
alter table public.participant_tokens enable row level security;

-- Lectura (anon) para Realtime; todas las escrituras pasan por rutas de servidor.
create policy "rooms_read" on public.rooms for select to anon, authenticated using (true);
create policy "participants_read" on public.participants for select to anon, authenticated using (true);

grant usage on schema public to anon, authenticated, service_role;
grant all on public.rooms, public.participants, public.participant_tokens to service_role;
grant select on public.rooms, public.participants to anon, authenticated;
revoke all on public.participant_tokens from anon, authenticated;

alter table public.participants replica identity full;
alter publication supabase_realtime add table public.rooms, public.participants;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('faces', 'faces', false, 2097152, array['image/png','image/webp','image/jpeg']);

-- Secreto del puente service-proxy (solo su SHA-256; el valor vive en SERVICE_PROXY_SECRET de Vercel).
create schema if not exists private;
revoke all on schema private from anon, authenticated, public;
create table private.app_config (key text primary key, value text not null);
revoke all on private.app_config from anon, authenticated, public;
grant usage on schema private to service_role;
grant select on private.app_config to service_role;
create or replace function public.service_proxy_secret_hash()
returns text language sql security definer set search_path = '' as $$
  select value from private.app_config where key = 'proxy_secret_sha256'
$$;
revoke all on function public.service_proxy_secret_hash() from public, anon, authenticated;
grant execute on function public.service_proxy_secret_hash() to service_role;
-- insert into private.app_config values ('proxy_secret_sha256', '<sha256 de SERVICE_PROXY_SECRET>');
