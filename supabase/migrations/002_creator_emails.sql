-- Shivabhi Stories: creators are recognised by email.
-- Run once in Supabase Dashboard > SQL Editor, AFTER 001_init.sql.
-- Safe to run again. Also safe if you already ran the earlier "roles" script.
--
-- How it works
--   * You store the creators' emails in creator_emails (bottom of this file).
--   * When someone logs in, is_creator() checks whether their CONFIRMED email is
--     in that list. Match = creator (dashboard + write access). No match = viewer.
--   * The list is invisible to the browser. Only you can edit it, here.

-- 1. The allow-list -----------------------------------------------------------
create table if not exists public.creator_emails (
  email text primary key,
  added_at timestamptz not null default now()
);

-- Always store emails trimmed and lower-case, so "Shivani@Gmail.com" still matches.
create or replace function public.normalize_creator_email() returns trigger
language plpgsql as
$$
begin
  new.email := lower(btrim(new.email));
  return new;
end
$$;
drop trigger if exists creator_emails_normalize on public.creator_emails;
create trigger creator_emails_normalize
  before insert or update on public.creator_emails
  for each row execute function public.normalize_creator_email();

-- RLS on with NO policies, plus no grants: the browser cannot read or change this table.
alter table public.creator_emails enable row level security;
revoke all on public.creator_emails from anon, authenticated;

-- 2. Keep anyone you already made a creator (old creators table or old profiles table)
do $$
begin
  if to_regclass('public.profiles') is not null then
    insert into public.creator_emails (email)
    select u.email from auth.users u join public.profiles p on p.id = u.id
     where p.role = 'creator' and u.email is not null
    on conflict do nothing;
  end if;
  if to_regclass('public.creators') is not null then
    insert into public.creator_emails (email)
    select u.email from auth.users u join public.creators c on c.user_id = u.id
     where u.email is not null
    on conflict do nothing;
  end if;
end
$$;

-- 3. is_creator() now means "my confirmed email is on the list" ------------------
-- Same name and signature as before, so every existing security rule keeps working.
-- email_confirmed_at must be set: nobody can claim a creator email without owning the inbox.
create or replace function public.is_creator() returns boolean
language sql stable security definer set search_path = public as
$$
  select exists (
    select 1
      from auth.users u
      join public.creator_emails c on c.email = lower(u.email)
     where u.id = auth.uid()
       and u.email_confirmed_at is not null
  )
$$;

-- 4. Retire the older approaches so there is a single source of truth ------------
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();
drop table if exists public.profiles;
drop function if exists public.block_role_change();
drop table if exists public.creators;

-- 5. ADD YOUR CREATORS (replace the emails, then run just this part) -------------
-- insert into public.creator_emails (email) values
--   ('shivani@example.com'),
--   ('abhishek@example.com')
-- on conflict do nothing;
--
-- See the list:
-- select email, added_at from public.creator_emails order by added_at;
--
-- Remove a creator (they become a normal viewer straight away):
-- delete from public.creator_emails where email = 'someone@example.com';
