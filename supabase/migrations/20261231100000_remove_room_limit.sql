-- Removes the Pro plan's limit of one room per free account until that plan
-- launches, for databases where 20261231020000_pro_plan.sql was run early.
-- Run in the Supabase SQL Editor. Safe to run more than once, and does nothing
-- where the limit was never added.

begin;

drop trigger if exists enforce_room_limit on public.rooms;
drop function if exists public.enforce_room_limit();

commit;
