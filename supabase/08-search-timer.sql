-- (#210, #212) The chord search runs on its own every 10 minutes, without the app being open,
-- and musical songs keep their album (the show's name) so they can be found.
-- Run once: Supabase → SQL Editor → New query → paste ALL → put your CRON_SECRET in step 4 → Run.
-- Safe: nothing is deleted.

-- 1. The album of each missing song (Apple files have it: "Wicked (Original Broadway Cast Recording)")
alter table public.song_requests add column if not exists album text;

-- 2. Save the album. A song that was already searched WITHOUT its album, and now arrives with a soundtrack / cast album,
--    is searched once more (the show's name can find it now).
create or replace function public.request_songs(songs jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.song_requests (key, title, artist, isrc, album)
  select left(s->>'title', 200) || '|' || left(s->>'artist', 200), left(s->>'title', 200), left(s->>'artist', 200),
         left(s->>'isrc', 20), nullif(left(s->>'album', 200), '')
  from (select value as s from jsonb_array_elements(songs) limit 1000) x
  where coalesce(s->>'title', '') <> '' and coalesce(s->>'artist', '') <> ''
  on conflict (key) do update set
    asked = song_requests.asked + 1,
    album = coalesce(song_requests.album, excluded.album),
    searched = case
      when song_requests.album is null and excluded.album ~* '(soundtrack|cast recording|motion picture|broadway|musical|television event|walt disney)'
      then false else song_requests.searched end;
$$;
revoke all on function public.request_songs(jsonb) from public, anon;
grant execute on function public.request_songs(jsonb) to authenticated;

-- 3. (#209) Songs with accented names (Beyoncé, Céline…) were never matched before the fix → search them again
update public.song_requests set searched = false where key ~ '[À-ÖØ-öø-ÿ]';

-- 4. The timer. Supabase's own scheduler (pg_cron) calls our search on Vercel every 10 minutes.
--    The secret is kept in Supabase's Vault (encrypted), never in the code.
--    Replace PASTE_YOUR_CRON_SECRET with the CRON_SECRET from Vercel (the same text as in GitHub). Keep the quotes.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
select vault.create_secret('PASTE_YOUR_CRON_SECRET', 'cron_secret');

select cron.unschedule('find-chords') where exists (select 1 from cron.job where jobname = 'find-chords');
select cron.schedule('find-chords', '*/10 * * * *', $$
  select net.http_get(
    url := 'https://guitar-kjdlmuuxl4jg.vercel.app/api/find-chords',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    timeout_milliseconds := 290000
  );
$$);

-- Check: should show 1 row, "find-chords" every 10 minutes
select jobname, schedule, active from cron.job where jobname = 'find-chords';
