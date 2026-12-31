-- Profile page: change your own name, and one goal with a target date.
-- Run in the Supabase SQL Editor after 20261231040000_study_kits.sql.
-- Works with or without 20261231020000_pro_plan.sql. Safe to run more than once.

begin;

-- Only these columns can be changed by users. A table-wide grant would let
-- people give themselves Pro through is_pro.
revoke update on public.profiles from anon, authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

drop policy if exists "Users change their own profile" on public.profiles;
create policy "Users change their own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Kept apart from profiles because roommates can read those.
create table if not exists public.goals (
  user_id uuid primary key references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  target_date date not null,
  started_at timestamptz not null default now()
);

alter table public.goals enable row level security;
revoke all on public.goals from anon, authenticated;
grant select, insert, update, delete on public.goals to authenticated;

drop policy if exists "Users manage their own goal" on public.goals;
create policy "Users manage their own goal" on public.goals
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

commit;
