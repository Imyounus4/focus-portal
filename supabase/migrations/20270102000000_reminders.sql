-- Counts the flashcards that are ready, and keeps where to send daily reminders.
-- Run in the Supabase SQL Editor after 20270101000000_card_reviews.sql.
-- Safe to run more than once.

begin;

-- Cards ready in someone's latest 100 quizzes, as the Study page counts them.
-- Runs with the caller's own permissions, so people can't see others' reviews.
create or replace function public.cards_due(
  today date,
  person uuid default auth.uid()
)
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  with quizzes as (
    select
      r.id,
      case
        when jsonb_typeof(r.study_kit -> 'flashcards') = 'array'
          then least(jsonb_array_length(r.study_kit -> 'flashcards'), 6)
        else 0
      end as cards
    from public.recaps r
    where r.user_id = person and r.study_kit is not null
    order by r.created_at desc
    limit 100
  )
  select greatest(
    0,
    coalesce((select sum(cards) from quizzes), 0)
    - (
      select count(*)
      from public.card_reviews c
      join quizzes q on q.id = c.recap_id
      where c.user_id = person and c.due_on > today
    )
  )::integer;
$$;

revoke all on function public.cards_due(date, uuid) from public, anon;
grant execute on function public.cards_due(date, uuid) to authenticated, service_role;

-- One row for each device that asked for reminders.
create table if not exists public.push_subscriptions (
  endpoint text primary key
    check (endpoint like 'https://%' and char_length(endpoint) <= 2000),
  user_id uuid not null references auth.users (id) on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_id_idx
  on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select, delete on public.push_subscriptions to authenticated;

drop policy if exists "Users see their own devices" on public.push_subscriptions;
create policy "Users see their own devices" on public.push_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users remove their own devices" on public.push_subscriptions;
create policy "Users remove their own devices" on public.push_subscriptions
  for delete to authenticated using (user_id = (select auth.uid()));

-- A shared device moves to whoever turned reminders on last.
create or replace function public.save_push_subscription(
  device_endpoint text,
  device_p256dh text,
  device_auth text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth)
  values (device_endpoint, auth.uid(), device_p256dh, device_auth)
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth;
end;
$$;

revoke all on function public.save_push_subscription(text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;

-- For the daily job on the server.
grant select, delete on public.push_subscriptions to service_role;
grant select on public.recaps, public.card_reviews to service_role;

commit;
