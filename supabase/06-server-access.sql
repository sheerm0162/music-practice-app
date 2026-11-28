-- The online search (#137, api/find-chords.js) runs as the "service_role" (the secret key).
-- New Supabase projects don't give it the tables automatically → "permission denied" (42501). This gives it only what it needs.
-- Run once: Supabase → SQL Editor → paste all → Run.
grant select, update on public.song_requests to service_role;
grant select, insert, update on public.song_chords to service_role;

-- Check: should show the rights above
select table_name, privilege_type from information_schema.role_table_grants
where grantee = 'service_role' and table_name in ('song_requests', 'song_chords') order by 1, 2;
