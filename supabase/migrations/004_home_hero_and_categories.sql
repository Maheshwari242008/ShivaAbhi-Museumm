-- Run once in Supabase -> SQL Editor.

-- 1) Home page: background photo + description text.
alter table site_settings add column if not exists hero_photo text;
alter table site_settings add column if not exists about_text text;

-- 2) Album categories: allow every category the dashboard and gallery use.
alter table albums drop constraint if exists albums_category_check;
alter table albums add constraint albums_category_check
  check (category in ('festival','anniversary','family','shivabhi','visits','shivabhi-wedding','vacation','other'));

  