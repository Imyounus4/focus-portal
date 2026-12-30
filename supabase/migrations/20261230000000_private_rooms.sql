-- Private rooms: a room, its sessions and its recaps are visible only to members.
-- Run in the Supabase SQL Editor. Safe to run more than once.
--
-- WARNING: this replaces every existing RLS policy on rooms, sessions, recaps and
-- room_members. Postgres policies are additive, so a leftover "anyone can read"
-- policy would keep rooms public.

begin;

-- Tables from CLAUDE.md. Skipped if they already exist.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  is_pro boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'stopped'
    check (status in ('running', 'paused', 'stopped')),
  started_at timestamptz,
  accumulated_seconds integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.recaps (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  duration_minutes integer not null,
  raw_note text not null,
  ai_summary text,
  focus_tag text,
  created_at timestamptz not null default now()
);

-- Membership

create table if not exists public.room_members (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create index if not exists room_members_user_id_idx
  on public.room_members (user_id);

-- Creators of rooms made before this migration keep access.
insert into public.room_members (room_id, user_id)
select r.id, r.created_by
from public.rooms r
join auth.users u on u.id = r.created_by
on conflict do nothing;

-- Functions. "security definer" lets these read room_members without going
-- through its own policy, which would otherwise recurse.

create or replace function public.is_room_member(target_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.room_members m
    where m.room_id = target_room_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.shares_room_with(other_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.room_members mine
    join public.room_members theirs on theirs.room_id = mine.room_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = other_user_id
  );
$$;

-- The only way to join someone else's room. Returns null if no room matches.
create or replace function public.join_room(code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  found_room_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  select r.id into found_room_id
  from public.rooms r
  where upper(r.invite_code) = upper(code)
  limit 1;

  if found_room_id is not null then
    insert into public.room_members (room_id, user_id)
    values (found_room_id, auth.uid())
    on conflict do nothing;
  end if;

  return found_room_id;
end;
$$;

create or replace function public.add_room_creator()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.room_members (room_id, user_id)
    values (new.id, new.created_by)
    on conflict do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists add_room_creator on public.rooms;
create trigger add_room_creator
  after insert on public.rooms
  for each row execute function public.add_room_creator();

revoke execute on function
  public.is_room_member(uuid),
  public.shares_room_with(uuid),
  public.join_room(text),
  public.add_room_creator()
from public, anon;

grant execute on function
  public.is_room_member(uuid),
  public.shares_room_with(uuid),
  public.join_room(text)
to authenticated;

-- Row Level Security

alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.sessions enable row level security;
alter table public.recaps enable row level security;

do $$
declare
  p record;
begin
  for p in
    select tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('rooms', 'room_members', 'sessions', 'recaps')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end;
$$;

grant select, insert on public.profiles to authenticated;
grant select, insert on public.rooms to authenticated;
grant select on public.room_members to authenticated;
grant select, insert, update on public.sessions to authenticated;
grant select, insert on public.recaps to authenticated;

-- created_by is checked too because "insert ... returning" applies this policy
-- before the trigger above has added the creator as a member.
create policy "Members read rooms" on public.rooms
  for select to authenticated
  using (created_by = (select auth.uid()) or public.is_room_member(id));

create policy "Users create their own rooms" on public.rooms
  for insert to authenticated
  with check (created_by = (select auth.uid()));

-- No insert policy: people join through join_room().
create policy "Members read the member list" on public.room_members
  for select to authenticated
  using (public.is_room_member(room_id));

create policy "Members read sessions" on public.sessions
  for select to authenticated
  using (public.is_room_member(room_id));

create policy "Members start their own sessions" on public.sessions
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_room_member(room_id));

create policy "Members update their own sessions" on public.sessions
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_room_member(room_id));

create policy "Members read recaps" on public.recaps
  for select to authenticated
  using (public.is_room_member(room_id));

create policy "Members add their own recaps" on public.recaps
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_room_member(room_id));

-- Existing profile policies are left alone; these are added alongside them.
drop policy if exists "Read own and roommates' profiles" on public.profiles;
create policy "Read own and roommates' profiles" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.shares_room_with(id));

drop policy if exists "Users create their own profile" on public.profiles;
create policy "Users create their own profile" on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()) and is_pro is not true);

commit;
