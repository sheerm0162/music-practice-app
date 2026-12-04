-- (#261) What friends do – for the admin only, without emails.
-- Run once: Supabase → SQL Editor → New query → paste ALL → Run. Safe: it only READS, nothing is changed or deleted.
--
-- One row per account: number (by join date), the nickname from the setup, admin / friend / test, joined, last login,
-- last time the app saved anything, how far the setup got, songs in the playlist (about), chords known, practice days,
-- the last practice day, steps done today, the star rating (#259) and how many reports they sent.
-- The app shows it on my computer: Profile → Developer → "Friends' activity". Anyone who isn't an admin gets no rows.

create or replace function public.friends_activity()
returns table (user_no bigint, name text, kind text, joined date, last_login date, last_active timestamptz, setup text,
               songs int, chords int, practice_days int, last_practice text, steps_today int, rating int, reports int)
language sql stable security definer set search_path = ''
as $$
  select
    row_number() over (order by u.created_at),
    left((select d.value #>> '{}' from public.user_data d where d.user_id = u.id and d.key = 'firstName'), 30),
    case when exists (select 1 from public.app_admins a where a.user_id = u.id) then 'admin'
         when u.email like '%+%' then 'test' else 'friend' end,
    u.created_at::date,
    u.last_sign_in_at::date,
    (select max(d.updated_at) from public.user_data d where d.user_id = u.id),
    (select d.value #>> '{}' from public.user_data d where d.user_id = u.id and d.key = 'setupStep'),
    (select greatest(0, cardinality(string_to_array(btrim(replace(replace(d.value #>> '{}', E'\r\n', E'\n'), E'\r', E'\n'), E'\n'), E'\n')) - 1)
       from public.user_data d where d.user_id = u.id and d.key = 'playlistText' and jsonb_typeof(d.value) = 'string'),
    (select jsonb_array_length(d.value) from public.user_data d where d.user_id = u.id and d.key = 'knownChords' and jsonb_typeof(d.value) = 'array'),
    (select jsonb_array_length(d.value) from public.user_data d where d.user_id = u.id and d.key = 'practiceDays' and jsonb_typeof(d.value) = 'array'),
    (select max(x.day) from public.user_data d cross join lateral jsonb_array_elements_text(d.value) as x(day)
       where d.user_id = u.id and d.key = 'practiceDays' and jsonb_typeof(d.value) = 'array'),
    (select jsonb_array_length(d.value -> 'done') from public.user_data d
       where d.user_id = u.id and d.key = 'todayPlan' and jsonb_typeof(d.value -> 'done') = 'array'
         and d.value ->> 'date' = to_char(now() at time zone 'Asia/Jerusalem', 'YYYY-MM-DD')),
    (select case when b.info ->> 'stars' ~ '^[1-5]$' then (b.info ->> 'stars')::int end from public.bug_reports b
       where b.user_id = u.id and b.info ->> 'kind' = 'rating' order by b.id desc limit 1),
    (select count(*)::int from public.bug_reports b where b.user_id = u.id and coalesce(b.info ->> 'kind', '') <> 'rating')
  from auth.users u
  where exists (select 1 from public.app_admins a where a.user_id = auth.uid()) -- admins only
  order by u.created_at
$$;
revoke all on function public.friends_activity() from public, anon;
grant execute on function public.friends_activity() to authenticated;

-- Check: this only says the function is there. The rows show in the app (Profile → Developer → "Friends' activity"):
-- the SQL editor isn't logged in as you, so here the function would return nothing.
select 'friends_activity is ready' as result;
