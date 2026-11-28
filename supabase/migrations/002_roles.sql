-- Shivabhi Stories: viewer / creator roles.
-- Run once in Supabase Dashboard > SQL Editor, AFTER 001_init.sql.
--
-- Model
--   * Every account (anyone who signs up) gets a profile with role = 'viewer'.
--   * Only the site owner can make someone a creator, by running one UPDATE in
--     this SQL Editor (see the bottom of this file). The browser can never do it.
--   * is_creator() reads that role, so every existing RLS policy keeps working.

-- 1. Profiles: one row per account, with its role ---------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  role text not null default 'viewer' check (role in ('viewer', 'creator')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- 2. Every new account becomes a VIEWER, always ------------------------------
-- The role is hard-coded here on purpose. Sign-up metadata is controlled by the
-- person signing up, so it is never read for the role.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    nullif(left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 60), ''),
    'viewer'
  )
  on conflict (id) do nothing;
  return new;
end
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Accounts that already exist ---------------------------------------------
insert into public.profiles (id, role)
select id, 'viewer' from auth.users
on conflict (id) do nothing;

-- Carry over anyone already in the old creators table, then retire that table
-- so there is only one place that says who is a creator.
do $$
begin
  if to_regclass('public.creators') is not null then
    update public.profiles p
       set role = 'creator'
      from public.creators c
     where c.user_id = p.id;
    drop table public.creators;
  end if;
end
$$;

-- 4. is_creator() now reads the profile role ---------------------------------
-- Same name and signature as before, so every policy that calls it is unchanged.
create or replace function public.is_creator() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'creator') $$;

-- 5. Who can touch profiles from the browser ---------------------------------
-- Rows are created only by the trigger above, so nobody gets insert or delete.
-- A signed-in user may read their own row and change ONLY their display name.
drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own" on public.profiles
  for select using (id = auth.uid());

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

-- Second lock on the same door: even if the grants above were ever loosened,
-- a signed-in user still cannot change a role. (In the SQL Editor auth.uid() is
-- null, which is how your own promote query gets through.)
create or replace function public.block_role_change() returns trigger
language plpgsql as
$$
begin
  if new.role is distinct from old.role and auth.uid() is not null then
    raise exception 'Only the site owner can change roles (use the SQL Editor).';
  end if;
  return new;
end
$$;

drop trigger if exists profiles_block_role_change on public.profiles;
create trigger profiles_block_role_change
  before update on public.profiles
  for each row execute function public.block_role_change();

-- 6. MAKE SOMEONE A CREATOR (run by you, in the SQL Editor only) --------------
-- First create the user in Authentication > Users (or let them sign up), then:
--
-- update public.profiles
--    set role = 'creator', display_name = 'Shivani'
--  where id = (select id from auth.users where email = 'shivani@example.com');
--
-- update public.profiles
--    set role = 'creator', display_name = 'Abhishek'
--  where id = (select id from auth.users where email = 'abhishek@example.com');
--
-- Check the result:
-- select u.email, p.role, p.display_name
--   from auth.users u join public.profiles p on p.id = u.id
--  order by p.role, u.email;
--
-- Take creator access away again:
-- update public.profiles set role = 'viewer'
--  where id = (select id from auth.users where email = 'someone@example.com');
