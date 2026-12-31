-- Cat house: each member's cat, daily targets, and group focus sessions.
-- Run in the Supabase SQL Editor after 20261231010000_live_recaps.sql.
-- Works with or without 20261231020000_pro_plan.sql. Safe to run more than once.

begin;

-- Each member's cat. Roommates see it, so it holds nothing private.
create table if not exists public.cats (
  user_id uuid primary key references auth.users (id) on delete cascade,
  coat text not null default 'ginger'
    check (coat in ('ginger', 'midnight', 'latte', 'calico', 'silver', 'snow')),
  accessory text not null default 'none'
    check (accessory in ('none', 'bell', 'bow', 'scarf', 'glasses', 'crown'))
);

-- Kept apart from cats because only its owner can see it.
create table if not exists public.daily_targets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  minutes integer not null check (minutes between 30 and 960)
);

-- The room's current group session, or its last one. Starting again replaces it.
-- mode: 'together' = one person leaving saddens the room's cat.
--       'solo'     = it saddens only that person's own cat.
create table if not exists public.group_sessions (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  mode text not null check (mode in ('together', 'solo')),
  goal_minutes integer not null check (goal_minutes between 5 and 240),
  break_minutes integer not null check (break_minutes between 0 and 60),
  ended_at timestamptz,
  updated_at timestamptz not null default now()
);

-- Who joined. Rows whose session_id isn't the room's current one are old.
-- base_seconds is what the timer already showed on joining, so earlier time
-- doesn't count. Break time is break_seconds plus the time since paused_at.
create table if not exists public.group_participants (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid not null,
  base_seconds integer not null default 0,
  break_seconds integer not null default 0,
  paused_at timestamptz,
  outcome text not null default 'active'
    check (outcome in ('active', 'done', 'left', 'removed')),
  updated_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

-- Browsers use updated_at to discard events that arrive out of order.
drop trigger if exists touch_group_session on public.group_sessions;
create trigger touch_group_session
  before insert or update on public.group_sessions
  for each row execute function public.touch_session();

drop trigger if exists touch_group_participant on public.group_participants;
create trigger touch_group_participant
  before insert or update on public.group_participants
  for each row execute function public.touch_session();

-- Internal helpers, not callable through the API.

create or replace function public.timer_seconds(timer public.sessions)
returns integer
language sql
stable
set search_path = ''
as $$
  select coalesce(timer.accumulated_seconds, 0) + case
    when timer.status = 'running' and timer.started_at is not null
      then greatest(0, floor(extract(epoch from now() - timer.started_at)))::integer
    else 0
  end;
$$;

-- Ends someone's part in the current group session. Being removed by the owner
-- isn't leaving early, so it doesn't upset the cat.
create or replace function public.finish_participant(
  target_room_id uuid,
  target_user_id uuid,
  timer_total integer
)
returns void
language sql
set search_path = ''
as $$
  update public.group_participants p
  set
    outcome = case
      when timer_total - p.base_seconds >= g.goal_minutes * 60 then 'done'
      when auth.uid() = target_user_id then 'left'
      else 'removed'
    end,
    paused_at = null
  from public.group_sessions g
  where g.room_id = target_room_id
    and g.id = p.session_id
    and g.ended_at is null
    and p.room_id = target_room_id
    and p.user_id = target_user_id
    and p.outcome = 'active';
$$;

-- Follows the timer, so breaks are measured by the database's clock and closing
-- the app or resetting the timer can't skip the rules.
create or replace function public.sync_participant()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  reached_goal boolean;
begin
  if tg_op = 'UPDATE' and new.status = old.status then
    return null;
  end if;

  if new.status = 'running' then
    update public.group_participants p
    set
      break_seconds = p.break_seconds
        + greatest(0, floor(extract(epoch from now() - p.paused_at)))::integer,
      paused_at = null
    where p.room_id = new.room_id
      and p.user_id = new.user_id
      and p.outcome = 'active'
      and p.paused_at is not null;
    return null;
  end if;

  if new.status = 'stopped' then
    if tg_op = 'UPDATE' then
      perform public.finish_participant(
        new.room_id, new.user_id, public.timer_seconds(old)
      );
    end if;
    return null;
  end if;

  select new.accumulated_seconds - p.base_seconds >= g.goal_minutes * 60
  into reached_goal
  from public.group_participants p
  join public.group_sessions g on g.room_id = p.room_id and g.id = p.session_id
  where p.room_id = new.room_id and p.user_id = new.user_id;

  if reached_goal then
    perform public.finish_participant(
      new.room_id, new.user_id, new.accumulated_seconds
    );
  else
    update public.group_participants p
    set paused_at = now()
    where p.room_id = new.room_id
      and p.user_id = new.user_id
      and p.outcome = 'active'
      and p.paused_at is null;
  end if;
  return null;
end;
$$;

drop trigger if exists sync_participant on public.sessions;
create trigger sync_participant
  after insert or update on public.sessions
  for each row execute function public.sync_participant();

-- Covers someone who joined but whose timer never started.
create or replace function public.finish_departed_participant()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.finish_participant(old.room_id, old.user_id, 0);
  return null;
end;
$$;

drop trigger if exists finish_departed_participant on public.room_members;
create trigger finish_departed_participant
  after delete on public.room_members
  for each row execute function public.finish_departed_participant();

-- What members can do

create or replace function public.start_group_session(
  target_room_id uuid,
  session_mode text,
  goal integer,
  break_allowance integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_room_owner(target_room_id);
  insert into public.group_sessions (room_id, mode, goal_minutes, break_minutes)
  values (target_room_id, session_mode, goal, break_allowance)
  on conflict (room_id) do update
  set
    id = gen_random_uuid(),
    mode = excluded.mode,
    goal_minutes = excluded.goal_minutes,
    break_minutes = excluded.break_minutes,
    ended_at = null;
end;
$$;

create or replace function public.end_group_session(target_room_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_room_owner(target_room_id);
  update public.group_sessions g
  set ended_at = now()
  where g.room_id = target_room_id and g.ended_at is null;
end;
$$;

-- Joining again after leaving early starts that person over. Joining twice does
-- nothing, so a double tap can't wipe their progress.
create or replace function public.join_group_session(target_room_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_id uuid;
  timer public.sessions;
begin
  if not public.is_room_member(target_room_id) then
    raise exception 'Not a member of this room' using errcode = '42501';
  end if;

  select g.id into current_id
  from public.group_sessions g
  where g.room_id = target_room_id and g.ended_at is null
  for share;
  if current_id is null then
    raise exception 'No group session is running' using errcode = '22023';
  end if;

  select s.* into timer
  from public.sessions s
  where s.room_id = target_room_id and s.user_id = auth.uid();

  insert into public.group_participants as p
    (room_id, user_id, session_id, base_seconds, paused_at)
  values (
    target_room_id,
    auth.uid(),
    current_id,
    -- A stopped timer starts again from zero.
    case when timer.status in ('running', 'paused')
      then public.timer_seconds(timer) else 0 end,
    case when timer.status = 'running' then null else now() end
  )
  on conflict (room_id, user_id) do update
  set
    session_id = excluded.session_id,
    base_seconds = excluded.base_seconds,
    break_seconds = 0,
    paused_at = excluded.paused_at,
    outcome = 'active'
  where p.session_id <> excluded.session_id
    or p.outcome in ('left', 'removed');
end;
$$;

create or replace function public.leave_group_session(target_room_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  timer public.sessions;
begin
  select s.* into timer
  from public.sessions s
  where s.room_id = target_room_id and s.user_id = auth.uid();
  perform public.finish_participant(
    target_room_id, auth.uid(), public.timer_seconds(timer)
  );
end;
$$;

revoke execute on function
  public.timer_seconds(public.sessions),
  public.finish_participant(uuid, uuid, integer),
  public.sync_participant(),
  public.finish_departed_participant()
from public, anon, authenticated;

revoke execute on function
  public.start_group_session(uuid, text, integer, integer),
  public.end_group_session(uuid),
  public.join_group_session(uuid),
  public.leave_group_session(uuid)
from public, anon;

grant execute on function
  public.start_group_session(uuid, text, integer, integer),
  public.end_group_session(uuid),
  public.join_group_session(uuid),
  public.leave_group_session(uuid)
to authenticated;

-- Row Level Security

alter table public.cats enable row level security;
alter table public.daily_targets enable row level security;
alter table public.group_sessions enable row level security;
alter table public.group_participants enable row level security;

revoke all on
  public.cats,
  public.daily_targets,
  public.group_sessions,
  public.group_participants
from anon, authenticated;

grant select, insert, update on public.cats to authenticated;
grant select, insert, update on public.daily_targets to authenticated;
-- Read-only: changes go through the functions above.
grant select on public.group_sessions to authenticated;
grant select on public.group_participants to authenticated;

drop policy if exists "Read own and roommates' cats" on public.cats;
create policy "Read own and roommates' cats" on public.cats
  for select to authenticated
  using (user_id = (select auth.uid()) or public.shares_room_with(user_id));

drop policy if exists "Users add their own cat" on public.cats;
create policy "Users add their own cat" on public.cats
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Users change their own cat" on public.cats;
create policy "Users change their own cat" on public.cats
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users manage their own target" on public.daily_targets;
create policy "Users manage their own target" on public.daily_targets
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Members read group sessions" on public.group_sessions;
create policy "Members read group sessions" on public.group_sessions
  for select to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "Members read participants" on public.group_participants;
create policy "Members read participants" on public.group_participants
  for select to authenticated
  using (public.is_room_member(room_id));

-- Realtime applies the RLS policies, so only room members receive changes.
do $$
declare
  live_table text;
begin
  foreach live_table in array array['group_sessions', 'group_participants'] loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = live_table
    ) then
      execute format(
        'alter publication supabase_realtime add table public.%I', live_table
      );
    end if;
  end loop;
end;
$$;

commit;
