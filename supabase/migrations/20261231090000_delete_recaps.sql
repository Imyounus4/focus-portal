-- Lets people delete their own study logs, solo or from a room.
-- Run in the Supabase SQL Editor after 20261231080000_remove_recap_limit.sql.
-- Safe to run more than once.

begin;

grant delete on public.recaps to authenticated;

drop policy if exists "Users delete their own recaps" on public.recaps;
create policy "Users delete their own recaps" on public.recaps
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- When a free quiz that was later deleted was made, and nothing about what was
-- in it. Without this, deleting a quiz would give back a free one.
create table if not exists public.deleted_free_quizzes (
  recap_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null
);

-- No policies: only the functions here use it.
alter table public.deleted_free_quizzes enable row level security;
revoke all on public.deleted_free_quizzes from anon, authenticated;

create or replace function public.count_deleted_quiz()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Only today's matter, so older ones are cleared out.
  delete from public.deleted_free_quizzes d
  where d.user_id = old.user_id and d.created_at < now() - interval '2 days';

  -- The user is already gone when their whole account is being deleted.
  if old.study_kit is not null
    and not old.used_own_key
    and old.created_at >= now() - interval '2 days'
    and exists (select 1 from auth.users u where u.id = old.user_id)
  then
    insert into public.deleted_free_quizzes (recap_id, user_id, created_at)
    values (old.id, old.user_id, old.created_at)
    on conflict do nothing;
  end if;
  return null;
end;
$$;

drop trigger if exists count_deleted_quiz on public.recaps;
create trigger count_deleted_quiz
  after delete on public.recaps
  for each row execute function public.count_deleted_quiz();

-- As in 20261231040000_study_kits.sql, plus quizzes deleted today.
-- The limit matches FREE_DAILY_QUIZZES in lib/recap.ts.
create or replace function public.quizzes_left_today()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  with today as (
    select date_trunc('day', now() at time zone 'Asia/Kolkata')
      at time zone 'Asia/Kolkata' as start
  )
  select case
    when exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.is_pro
    ) then null
    else greatest(0, 5 - (
      select count(*)
      from public.recaps r, today
      where r.user_id = auth.uid()
        and r.study_kit is not null
        and not r.used_own_key
        and r.created_at >= today.start
    ) - (
      select count(*)
      from public.deleted_free_quizzes d, today
      where d.user_id = auth.uid() and d.created_at >= today.start
    ))::integer
  end;
$$;

revoke execute on function public.count_deleted_quiz()
from public, anon, authenticated;
revoke execute on function public.quizzes_left_today() from public, anon;
grant execute on function public.quizzes_left_today() to authenticated;

commit;
