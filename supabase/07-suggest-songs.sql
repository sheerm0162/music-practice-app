-- Song suggestions from the shared chord library (#196).
-- "Songs you can play": library songs whose chords you know, or that need only 1 more chord (3 if you know almost none).
-- Songs that need only easy open chords come first, then songs by artists from your own playlist. Max 40 songs per call (users still can't list the whole table).
-- Run once: Supabase → SQL Editor → paste all → Run.

create or replace function public.suggest_songs(known text[], artists text[] default '{}', max_missing int default 1)
returns table (key text, content jsonb, missing text[])
language sql stable security definer set search_path = ''
as $$
  with songs as (
    select s.key, s.content,
      -- chord roots: "G/B" → "G" (the app checks again with its own rules)
      array(select distinct split_part(c, '/', 1) from jsonb_array_elements_text(s.content->'chords') c) as chords
    from public.song_chords s
    where s.key like '%|%' and s.key not like 'n:%' and s.key not like 's:%' and s.key not like 'isrc:%'
      and jsonb_typeof(s.content->'chords') = 'array' and jsonb_array_length(s.content->'chords') >= 1 -- (#228) no 3-chord rule: 1–2 chord pages are checked (the chords written many times = a whole song)
  ), scored as (
    select key, content, array(select c from unnest(chords) c where c <> all (coalesce(known, '{}'))) as missing from songs
  )
  select key, content, missing from scored
  where cardinality(coalesce(known, '{}')) <= 200 and cardinality(coalesce(artists, '{}')) <= 500
    and cardinality(missing) <= least(greatest(max_missing, 0), 3)
  -- easy open chords to learn first, then FEWER new chords (#226, like the app #219), then my artists
  order by cardinality(array(select c from unnest(missing) c where c <> all (array['C','D','E','G','A','Am','Em','Dm']))),
    cardinality(missing), (lower(split_part(key, '|', 2)) = any (coalesce(artists, '{}'))) desc, random()
  limit 40
$$;
revoke all on function public.suggest_songs(text[], text[], int) from public, anon;
grant execute on function public.suggest_songs(text[], text[], int) to authenticated;

-- Check: songs you can play with only Am + Em (should list a few, e.g. גם זה יעבור)
select key, missing from public.suggest_songs(array['Am','Em'], '{}', 0) limit 5;
