-- #275 (5 Dec) Old misses are searched again EVERY DAY, with a daily limit (Sheer).
-- Before (#238, 09-search-again.sql): 30 days after the last search, then 60, 90… and at most 400 a day.
-- Now: any miss not searched in the last 20 hours can be taken, the ones searched longest ago first, at most 300 a day.
-- Today (~300 misses) every miss is checked about once a day; with more users it slows down by itself
-- (e.g. every 3–4 days) and never asks the chord sites for too much. New users' songs always come first
-- (the timer only takes old misses when no new song waits – api/find-chords.js, no code change needed).
-- Run once in Supabase → SQL Editor. Safe to run again.

create or replace function public.search_again(n int, ver int) returns setof public.song_requests
language sql security definer set search_path = public as $$
  select r.* from public.song_requests r
  where r.searched and r.found is not true
    and (r.version < ver or r.searched_at is null or r.searched_at < now() - interval '20 hours')
    and not exists (select 1 from public.song_chords c where c.key = r.key)
    and (select count(*) from public.song_requests x where x.again_at > now() - interval '1 day') < 300
  order by (r.version < ver) desc, r.searched_at asc nulls first, r.asked desc
  limit least(n, 50);
$$;

revoke all on function public.search_again(int, int) from public, anon, authenticated;
grant execute on function public.search_again(int, int) to service_role;

-- Check: how many old misses can be searched again now, and how many were searched again in the last day (limit 300)
select count(*) filter (where searched and found is not true and (searched_at is null or searched_at < now() - interval '20 hours')) as misses_ready_now,
       count(*) filter (where again_at > now() - interval '1 day') as searched_again_last_day
from public.song_requests;
