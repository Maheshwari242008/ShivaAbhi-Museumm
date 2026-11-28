-- Allow the new album categories (Shivabhi, Visits).
-- Run this once in Supabase -> SQL Editor.
alter table albums drop constraint if exists albums_category_check;
alter table albums add constraint albums_category_check
  check (category in ('festival','anniversary','family','shivabhi','visits','other'));
