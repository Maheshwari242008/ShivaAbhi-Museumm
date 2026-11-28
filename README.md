# Shivabhi Stories – Digital Fan Museum

React + Vite + TypeScript + Tailwind v4 + Supabase.

## Setup
1. `npm install`
2. Create a Supabase project (supabase.com). In **SQL Editor**, run `supabase/migrations/001_init.sql`, then `supabase/migrations/002_creator_emails.sql`, then optionally `supabase/seed.sql`.
3. In **Authentication > Users**, add the creators' accounts (Shivani and Abhishek) with email and password and tick **Auto Confirm User**. Do this first, so nobody else can register those emails.
4. In the SQL Editor, add their emails to the creators list (query at the bottom of `002_creator_emails.sql`). Anyone who logs in with a confirmed email on that list is a creator and goes to the dashboard. Everyone else who signs up is a viewer. Keep **Confirm email** switched on in Authentication > Providers > Email.
5. Copy `.env.example` to `.env` and paste your **Project URL** and **anon public key** (Project Settings > API). Never use the service_role key in this app.
6. `npm run dev`, then open the address shown. Viewers log in at `/login`; creators at `/creator-login`.

## Deploy (Vercel)
Import the GitHub repo, add the two `VITE_SUPABASE_*` environment variables, deploy. `vercel.json` handles page refreshes.
In Supabase > Authentication > URL Configuration, add your Vercel URL as the Site URL.

## Themes
Four themes live in `src/index.css` (`data-theme` on `<html>`). Visitors pick their own; creators set the default in Dashboard > Settings.

## Not built yet
Fan Moments, Calendar, On This Day, Yearly Memory Book, Journey editor, album photo viewer (lightbox).
