-- (#257) One pause per chord site.
-- Run once: Supabase → SQL Editor → New query → paste ALL → Run. Safe: nothing is deleted, no secret needed.
--
-- When a chord site blocks our server (403 / 429 / 503) or shows a bot check, ONLY that site is paused
-- (15 minutes, or 6 hours after a bot check) and the other sites go on. The pause is kept here, so both the
-- every-minute timer and the searches an open app starts obey it. Before, only the timer waited.
-- Until this is run, the server works the old way (api/find-chords.js checks if the table answers).

create table if not exists public.site_pause (
  site   text primary key,                   -- the site's address, e.g. 'www.chordie.com'
  until  timestamptz not null,               -- no requests to this site before this time
  reason text,                               -- what the site answered ('HTTP 429', 'bot check at …')
  set_at timestamptz not null default now()
);
alter table public.site_pause enable row level security; -- no policies = no app user can read or change it
revoke all on public.site_pause from anon, authenticated;
grant select, insert, update on public.site_pause to service_role; -- only the server (api/find-chords.js)

-- Check: an empty list = no site is paused now.
select site, until, reason from public.site_pause where until > now();
