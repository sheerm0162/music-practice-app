-- v0.2 database setup (decision #23: one row per user per item, same keys as the browser).
-- Run once in Supabase → SQL Editor → New query → paste → Run.

-- The table: each row = one saved item ("knownChords", "songMarks", ...) of one user.
create table if not exists public.user_data (
  user_id    uuid not null references auth.users (id) on delete cascade, -- who it belongs to
  key        text not null,                                              -- e.g. 'knownChords'
  value      jsonb not null,                                             -- the saved value
  updated_at timestamptz not null default now(),                         -- for "last change wins"
  primary key (user_id, key)
);

-- Safety rule (Row Level Security): every user can see and change ONLY their own rows.
-- This is what makes it ready for more users later.
alter table public.user_data enable row level security;

create policy "read own data"   on public.user_data for select using (auth.uid() = user_id);
create policy "add own data"    on public.user_data for insert with check (auth.uid() = user_id);
create policy "change own data" on public.user_data for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own data" on public.user_data for delete using (auth.uid() = user_id);

-- Let the app reach this table – only for logged-in users ("authenticated"), never for visitors ("anon").
-- (Needed because "Grant API access to new tables automatically" is OFF – the safer setting.)
grant select, insert, update, delete on public.user_data to authenticated;
