-- Phase 4, step 1 (#61): every user has only their OWN playlist.
-- Run once in Supabase → SQL Editor → New query → paste → Run.
-- Safe: nothing is deleted. Sheer's marks and data stay as they are.

-- 1. Sheer's song files (incl. the playlist): admins only (before: every logged-in user).
drop policy if exists "logged-in users read" on public.app_data;
drop policy if exists "admins read" on public.app_data;
create policy "admins read" on public.app_data for select to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = auth.uid()));

-- 2. The shared chord list: one row per song. It doesn't say whose playlist a song came from.
create table if not exists public.song_chords (
  key        text primary key,            -- "title|artist"
  content    jsonb not null,              -- chords, capo, difficulty, url, site, guitar mark
  updated_at timestamptz not null default now()
);
alter table public.song_chords enable row level security;
drop policy if exists "admins read songs" on public.song_chords;
drop policy if exists "admins add songs" on public.song_chords;
drop policy if exists "admins change songs" on public.song_chords;
create policy "admins read songs" on public.song_chords for select to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = auth.uid()));
create policy "admins add songs" on public.song_chords for insert to authenticated
  with check (exists (select 1 from public.app_admins a where a.user_id = auth.uid()));
create policy "admins change songs" on public.song_chords for update to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.app_admins a where a.user_id = auth.uid()));
revoke all on public.song_chords from anon, authenticated;
grant select, insert, update on public.song_chords to authenticated;

-- 3. Users can't list the table. They can only ask about song names they already have (max 500 at a time).
create or replace function public.lookup_songs(keys text[])
returns table (key text, content jsonb)
language sql stable security definer set search_path = ''
as $$
  select s.key, s.content from public.song_chords s
  where cardinality(keys) <= 500 and s.key = any (keys)
$$;
revoke all on function public.lookup_songs(text[]) from public, anon;
grant execute on function public.lookup_songs(text[]) to authenticated;

-- 4. Check: should show ONE email (yours).
select u.email from public.app_admins a join auth.users u on u.id = a.user_id;
