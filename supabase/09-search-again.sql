-- (#238) Search missed songs again + the timer every minute.
-- Run once: Supabase → SQL Editor → New query → paste ALL → Run. Safe: nothing is deleted, no secret needed
-- (the timer uses the cron_secret already saved in Supabase's Vault by 08-search-timer.sql).

-- 1. What happened to each search: when, how many tries, which search version, found or not, and why not
alter table public.song_requests add column if not exists searched_at timestamptz;
alter table public.song_requests add column if not exists tries int not null default 0;
alter table public.song_requests add column if not exists version int not null default 0;
alter table public.song_requests add column if not exists found boolean;
alter table public.song_requests add column if not exists miss_reason text;
alter table public.song_requests add column if not exists again_at timestamptz; -- the last time it was searched AGAIN
update public.song_requests r set found = true
where r.found is null and exists (select 1 from public.song_chords c where c.key = r.key);

-- 2. A lock: only one timer search at a time, and a pause after a site blocks us. Only the server can use it.
create table if not exists public.search_lock (id int primary key, until timestamptz not null default now());
insert into public.search_lock (id) values (1) on conflict (id) do nothing;
alter table public.search_lock enable row level security; -- no policies = no app user can read or change it

create or replace function public.take_search(seconds int) returns boolean
language sql security definer set search_path = public as $$
  with t as (update public.search_lock set until = now() + make_interval(secs => seconds)
             where id = 1 and until < now() returning 1)
  select exists (select 1 from t);
$$;
create or replace function public.hold_search(seconds int) returns void
language sql security definer set search_path = public as $$
  update public.search_lock set until = now() + make_interval(secs => seconds) where id = 1;
$$;

-- 3. Old misses to search again: a newer search version, or 30 days after the last search (60 after the 2nd, 90…).
--    Never a song that has chords now. At most 400 a day, so the free plans are never used up.
create or replace function public.search_again(n int, ver int) returns setof public.song_requests
language sql security definer set search_path = public as $$
  select r.* from public.song_requests r
  where r.searched and r.found is not true
    and (r.version < ver or r.searched_at is null or r.searched_at < now() - interval '30 days' * greatest(r.tries, 1))
    and not exists (select 1 from public.song_chords c where c.key = r.key)
    and (select count(*) from public.song_requests x where x.again_at > now() - interval '1 day') < 400
  order by r.asked desc, r.created_at
  limit least(n, 50);
$$;

revoke all on function public.take_search(int) from public, anon, authenticated;
revoke all on function public.hold_search(int) from public, anon, authenticated;
revoke all on function public.search_again(int, int) from public, anon, authenticated;
grant execute on function public.take_search(int) to service_role;
grant execute on function public.hold_search(int) to service_role;
grant execute on function public.search_again(int, int) to service_role;
grant select, update on public.search_lock to service_role;

-- 4. The timer: every minute (was every 10). Each call searches ~35 s, so calls don't overlap (and the lock makes sure).
select cron.unschedule('find-chords') where exists (select 1 from cron.job where jobname = 'find-chords');
select cron.schedule('find-chords', '* * * * *', $$
  select net.http_get(
    url := 'https://guitar-kjdlmuuxl4jg.vercel.app/api/find-chords',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    timeout_milliseconds := 120000
  );
$$);

-- Check: 1 row, "find-chords" every minute (* * * * *) · and how many old misses wait to be searched again
select jobname, schedule, active from cron.job where jobname = 'find-chords';
select count(*) filter (where searched and found is not true) as misses_to_search_again,
       count(*) filter (where found) as found, count(*) filter (where not searched) as waiting
from public.song_requests;
