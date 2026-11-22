-- Decision #45: the song data (playlist + chord names + links) moves out of the app's code
-- into this private table. Only logged-in users can read it; only admins can change it.
-- Run once in Supabase → SQL Editor → New query → paste → Run.

-- 1. Admins = who may upload the data. Right now sign-up is closed, so the only user is Sheer
--    → this copies that one account in. (Check the result at the bottom: it should show ONE email.)
create table if not exists public.app_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
insert into public.app_admins (user_id) select id from auth.users on conflict do nothing;
alter table public.app_admins enable row level security;
create policy "see own admin row" on public.app_admins for select using (auth.uid() = user_id);
grant select on public.app_admins to authenticated;

-- 2. The data: one row per file (playlist, manualChords, autoChords, foundLinks, linkFixes).
create table if not exists public.app_data (
  name       text primary key,
  content    jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.app_data enable row level security;
create policy "logged-in users read" on public.app_data for select to authenticated using (true);
create policy "admins add"    on public.app_data for insert to authenticated
  with check (exists (select 1 from public.app_admins a where a.user_id = auth.uid()));
create policy "admins change" on public.app_data for update to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.app_admins a where a.user_id = auth.uid()));
-- Logged-in users only – never visitors ("anon").
grant select, insert, update on public.app_data to authenticated;

-- 3. Check: who became admin? Should be only your email.
select u.email from public.app_admins a join auth.users u on u.id = a.user_id;
