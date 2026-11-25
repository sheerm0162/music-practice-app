-- Bug reports (#110): users send, only admins (Sheer) read.
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe: nothing is deleted.

create table if not exists public.bug_reports (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  message    text not null default '' check (length(message) <= 2000),
  screenshot text check (screenshot is null or (length(screenshot) <= 900000 and screenshot like 'data:image/jpeg;base64,%')),
  info       jsonb not null default '{}' check (length(info::text) <= 20000),
  check (message <> '' or screenshot is not null)
);
alter table public.bug_reports enable row level security;

-- Max 20 reports a day per user (so nobody fills the database).
create or replace function public.can_report_bug()
returns boolean language sql stable security definer set search_path = ''
as $$
  select count(*) < 20 from public.bug_reports b
  where b.user_id = auth.uid() and b.created_at > now() - interval '1 day'
$$;
revoke all on function public.can_report_bug() from public, anon;
grant execute on function public.can_report_bug() to authenticated;

drop policy if exists "send own report" on public.bug_reports;
drop policy if exists "admins read reports" on public.bug_reports;
create policy "send own report" on public.bug_reports for insert to authenticated
  with check (auth.uid() = user_id and public.can_report_bug());
create policy "admins read reports" on public.bug_reports for select to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = auth.uid()));
revoke all on public.bug_reports from anon, authenticated;
grant select on public.bug_reports to authenticated;
-- The user fills only these; the id, the time and who sent it are set by the database.
grant insert (message, screenshot, info) on public.bug_reports to authenticated;

-- Check: should show 2 rows (the two rules).
select policyname from pg_policies where tablename = 'bug_reports';
