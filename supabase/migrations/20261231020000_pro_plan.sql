-- Pro plan: free-tier limits, and is_pro locked so only the server can grant it.
-- Run in the Supabase SQL Editor after 20261231010000_live_recaps.sql.
-- Safe to run more than once.

begin;

-- Signed-in users may edit only their name and avatar. Without this, any
-- "update own profile" policy would let people give themselves Pro.
revoke insert, update on public.profiles from anon, authenticated;
grant insert (id, display_name, avatar_url) on public.profiles to authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

-- One row per Razorpay webhook event, for duplicate checks and support.
create table if not exists public.payment_events (
  event_id text primary key,
  event_type text not null,
  payment_id text,
  order_id text,
  user_id uuid,
  amount integer,
  created_at timestamptz not null default now()
);

-- No policies: only the service role can read or write payments.
alter table public.payment_events enable row level security;
revoke all on public.payment_events from anon, authenticated;
grant select, insert on public.payment_events to service_role;
grant select, insert, update on public.profiles to service_role;

-- The limits below match lib/plans.ts.

create or replace function public.current_user_is_pro()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.is_pro from public.profiles p where p.id = auth.uid()), false
  );
$$;

-- AI recaps the signed-in user has left today, or null if unlimited. Days start
-- at midnight in India. This sees every recap, including those from rooms the
-- user has left, so leaving a room doesn't reset the count.
create or replace function public.recaps_left_today()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.current_user_is_pro() then null
    else greatest(0, 5 - (
      select count(*)
      from public.recaps r
      where r.user_id = auth.uid()
        and r.created_at >= date_trunc('day', now() at time zone 'Asia/Kolkata')
          at time zone 'Asia/Kolkata'
    ))::integer
  end;
$$;

-- Triggers enforce the limits even for requests that skip the app. The advisory
-- lock makes one person's simultaneous requests queue up to be counted.
-- auth.uid() is null for the service role and the SQL Editor, which are exempt.

create or replace function public.enforce_room_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or public.current_user_is_pro() then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  if exists (select 1 from public.rooms r where r.created_by = auth.uid()) then
    raise exception 'upgrade_required';
  end if;
  return new;
end;
$$;

create or replace function public.enforce_recap_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  -- A back-dated recap would dodge the count, and could fake a streak.
  new.created_at := now();

  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  if public.recaps_left_today() = 0 then
    raise exception 'upgrade_required';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_room_limit on public.rooms;
create trigger enforce_room_limit
  before insert on public.rooms
  for each row execute function public.enforce_room_limit();

drop trigger if exists enforce_recap_limit on public.recaps;
create trigger enforce_recap_limit
  before insert on public.recaps
  for each row execute function public.enforce_recap_limit();

revoke execute on function
  public.current_user_is_pro(),
  public.recaps_left_today(),
  public.enforce_room_limit(),
  public.enforce_recap_limit()
from public, anon, authenticated;

grant execute on function public.recaps_left_today() to authenticated;

commit;
