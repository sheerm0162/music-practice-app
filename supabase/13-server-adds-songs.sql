-- (#283) The search server may add a missing song to the search list itself
-- (when the app's own add didn't get there). Safe: adds a permission only, nothing is deleted.
grant insert on public.song_requests to service_role;

-- Check: should show INSERT, SELECT, UPDATE
select privilege_type from information_schema.role_table_grants
where grantee = 'service_role' and table_name = 'song_requests' order by 1;
