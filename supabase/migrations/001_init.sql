-- Shivabhi Stories: run once in Supabase Dashboard > SQL Editor.

create table if not exists creators (
  user_id uuid primary key references auth.users on delete cascade,
  display_name text
);

create or replace function is_creator() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from creators where user_id = auth.uid()) $$;

create table if not exists albums (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text not null default 'other' check (category in ('festival','anniversary','family','other')),
  event_date date,
  cover_path text,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists memories (
  id uuid primary key default gen_random_uuid(),
  album_id uuid references albums on delete set null,
  type text not null check (type in ('photo','video','audio')),
  storage_path text not null,
  title text,
  description text,
  taken_on date,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists memories_taken_on_idx on memories (taken_on);
create index if not exists memories_album_idx on memories (album_id);

create table if not exists journey_events (
  id uuid primary key default gen_random_uuid(),
  event_date date not null,
  title text not null,
  story text,
  image_path text,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists fan_moments (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('fan_art','interaction','appreciation')),
  name text check (char_length(name) <= 60),
  caption text check (char_length(caption) <= 300),
  image_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table if not exists fanbook_notes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  city text check (char_length(city) <= 60),
  message text not null check (char_length(message) between 3 and 500),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index if not exists fanbook_status_idx on fanbook_notes (status, created_at);

create table if not exists site_settings (
  id int primary key default 1 check (id = 1),
  default_theme text not null default 'lavender' check (default_theme in ('lavender','golden','pastel','midnight')),
  site_title text not null default 'Welcome to the Digital Museum of Shivabhi Stories',
  tagline text not null default 'Where love, laughter and memories are forever preserved',
  family_photo_1 text,
  family_photo_2 text
);
insert into site_settings (id) values (1) on conflict do nothing;

-- Row Level Security -------------------------------------------------------
alter table creators enable row level security;
alter table albums enable row level security;
alter table memories enable row level security;
alter table journey_events enable row level security;
alter table fan_moments enable row level security;
alter table fanbook_notes enable row level security;
alter table site_settings enable row level security;

create policy "creators read self" on creators for select using (user_id = auth.uid());

create policy "albums public read" on albums for select using (is_public or is_creator());
create policy "albums creator write" on albums for all using (is_creator()) with check (is_creator());

create policy "memories public read" on memories for select using (is_public or is_creator());
create policy "memories creator write" on memories for all using (is_creator()) with check (is_creator());

create policy "journey public read" on journey_events for select using (is_public or is_creator());
create policy "journey creator write" on journey_events for all using (is_creator()) with check (is_creator());

create policy "settings public read" on site_settings for select using (true);
create policy "settings creator write" on site_settings for update using (is_creator()) with check (is_creator());

create policy "fanbook approved read" on fanbook_notes for select using (status = 'approved' or is_creator());
create policy "fanbook anyone submits" on fanbook_notes for insert with check (status = 'pending');
create policy "fanbook creator manage" on fanbook_notes for update using (is_creator()) with check (is_creator());
create policy "fanbook creator delete" on fanbook_notes for delete using (is_creator());

create policy "fan moments approved read" on fan_moments for select using (status = 'approved' or is_creator());
create policy "fan moments anyone submits" on fan_moments for insert with check (status = 'pending');
create policy "fan moments creator manage" on fan_moments for update using (is_creator()) with check (is_creator());
create policy "fan moments creator delete" on fan_moments for delete using (is_creator());

-- Storage buckets ------------------------------------------------------------
-- memories: private (served with signed URLs); site: public site images; fan-uploads: public, 5 MB images.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('memories', 'memories', false, 52428800, null),
  ('site', 'site', true, 10485760, array['image/jpeg','image/png','image/webp']),
  ('fan-uploads', 'fan-uploads', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "memories read allowed" on storage.objects for select using (
  bucket_id = 'memories' and (
    is_creator()
    or exists (select 1 from public.memories m where m.storage_path = name and m.is_public)
    or exists (select 1 from public.albums a where a.cover_path = name and a.is_public)
  )
);
create policy "memories creator write" on storage.objects for insert with check (bucket_id = 'memories' and is_creator());
create policy "memories creator update" on storage.objects for update using (bucket_id = 'memories' and is_creator());
create policy "memories creator delete" on storage.objects for delete using (bucket_id = 'memories' and is_creator());

create policy "site public read" on storage.objects for select using (bucket_id = 'site');
create policy "site creator write" on storage.objects for insert with check (bucket_id = 'site' and is_creator());
create policy "site creator update" on storage.objects for update using (bucket_id = 'site' and is_creator());
create policy "site creator delete" on storage.objects for delete using (bucket_id = 'site' and is_creator());

create policy "fan uploads read" on storage.objects for select using (bucket_id = 'fan-uploads');
create policy "fan uploads anyone adds" on storage.objects for insert with check (bucket_id = 'fan-uploads');
create policy "fan uploads creator delete" on storage.objects for delete using (bucket_id = 'fan-uploads' and is_creator());
