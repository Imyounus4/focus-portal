-- Live recaps: delivers new recaps to everyone in the room through Realtime.
-- Run in the Supabase SQL Editor after 20261231000000_live_timers.sql.
-- Safe to run more than once.

begin;

create index if not exists recaps_room_id_created_at_idx
  on public.recaps (room_id, created_at desc);

-- Realtime applies the RLS policies, so only room members receive recaps.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'recaps'
  ) then
    alter publication supabase_realtime add table public.recaps;
  end if;
end;
$$;

commit;
