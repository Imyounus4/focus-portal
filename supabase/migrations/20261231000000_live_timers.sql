-- Live timers: one session row per person per room, delivered through Realtime.
-- Run in the Supabase SQL Editor after 20261230000000_private_rooms.sql.
-- Safe to run more than once.

begin;

-- The timer upserts on (room_id, user_id). If someone has several rows for the
-- same room, only the most recently updated one is kept.
delete from public.sessions s
using (
  select
    id,
    row_number() over (
      partition by room_id, user_id
      order by updated_at desc nulls last, id
    ) as position
  from public.sessions
) ranked
where ranked.id = s.id and ranked.position > 1;

create unique index if not exists sessions_room_id_user_id_key
  on public.sessions (room_id, user_id);

-- Browsers use updated_at to discard events that arrive late or out of order,
-- so it has to come from one clock: the database's.
create or replace function public.touch_session()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists touch_session on public.sessions;
create trigger touch_session
  before insert or update on public.sessions
  for each row execute function public.touch_session();

-- Realtime applies the RLS policies, so only room members receive changes.
do $$
begin
  if not exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    create publication supabase_realtime;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'sessions'
  ) then
    alter publication supabase_realtime add table public.sessions;
  end if;
end;
$$;

commit;
