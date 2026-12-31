-- Solo sessions: recaps without a room, which only their owner can see.
-- Run in the Supabase SQL Editor after 20261231060000_member_names.sql.
-- Safe to run more than once. Room recaps keep their existing rules.

begin;

-- Null means a solo session.
alter table public.recaps alter column room_id drop not null;

-- The room policies check membership, which is never true without a room.
drop policy if exists "Users read their own solo recaps" on public.recaps;
create policy "Users read their own solo recaps" on public.recaps
  for select to authenticated
  using (room_id is null and user_id = (select auth.uid()));

drop policy if exists "Users add their own solo recaps" on public.recaps;
create policy "Users add their own solo recaps" on public.recaps
  for insert to authenticated
  with check (room_id is null and user_id = (select auth.uid()));

commit;
