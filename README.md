# Shivabhi Stories – Digital Fan Museum

React + Vite + TypeScript + Tailwind v4 + Supabase.

## Setup
1. `npm install`
2. Create a Supabase project (supabase.com). In **SQL Editor**, run `supabase/migrations/001_init.sql`, then `supabase/migrations/002_roles.sql`, then optionally `supabase/seed.sql`.
3. In **Authentication > Users**, add two users (Shivani and Abhishek) with email and password. Anyone else who signs up on the site is automatically a **viewer**.
4. In the SQL Editor, make those two creators with the `update public.profiles set role = 'creator' ...` queries at the bottom of `002_roles.sql`. This is the only way to become a creator.
5. Copy `.env.example` to `.env` and paste your **Project URL** and **anon public key** (Project Settings > API). Never use the service_role key in this app.
6. `npm run dev`, then open the address shown. Log in at `/login`.

## Deploy (Vercel)
Import the GitHub repo, add the two `VITE_SUPABASE_*` environment variables, deploy. `vercel.json` handles page refreshes.
In Supabase > Authentication > URL Configuration, add your Vercel URL as the Site URL.

## Themes
Four themes live in `src/index.css` (`data-theme` on `<html>`). Visitors pick their own; creators set the default in Dashboard > Settings.

## Not built yet
Fan Moments, Calendar, On This Day, Yearly Memory Book, Journey editor, album photo viewer (lightbox).
