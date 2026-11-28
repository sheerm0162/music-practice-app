-- Songs without chords yet (#136): the app adds them here, so we know what to search for.
-- No user id is saved – only the song name. Only admins (Sheer) can read the list.
-- Run once: Supabase → SQL Editor → paste all → Run.

create table if not exists public.song_requests (
  key text primary key,          -- "title|artist"
  title text not null,
  artist text not null,
  isrc text,
  asked int not null default 1,  -- how many times it was asked for (by any user)
  searched boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.song_requests enable row level security;

drop policy if exists "admins read requests" on public.song_requests;
drop policy if exists "admins change requests" on public.song_requests;
create policy "admins read requests" on public.song_requests for select to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = auth.uid()));
create policy "admins change requests" on public.song_requests for update to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = auth.uid()));

-- Logged-in users add songs ONLY through this function (max 1000, short names), never read the table.
create or replace function public.request_songs(songs jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.song_requests (key, title, artist, isrc)
  select left(s->>'title', 200) || '|' || left(s->>'artist', 200), left(s->>'title', 200), left(s->>'artist', 200), left(s->>'isrc', 20)
  from (select value as s from jsonb_array_elements(songs) limit 1000) x
  where coalesce(s->>'title', '') <> '' and coalesce(s->>'artist', '') <> ''
  on conflict (key) do update set asked = song_requests.asked + 1;
$$;
revoke all on function public.request_songs(jsonb) from public, anon;
grant execute on function public.request_songs(jsonb) to authenticated;

-- Check: should show 2 rows
select policyname from pg_policies where tablename = 'song_requests';
