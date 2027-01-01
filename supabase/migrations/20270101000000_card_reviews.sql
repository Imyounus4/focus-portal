-- Remembers when each flashcard should come back on the Study page.
-- Run in the Supabase SQL Editor. Safe to run more than once.

begin;

create table if not exists public.card_reviews (
  user_id uuid not null references auth.users (id) on delete cascade,
  recap_id uuid not null references public.recaps (id) on delete cascade,
  card_index smallint not null check (card_index between 0 and 20),
  box smallint not null check (box between 0 and 10),
  due_on date not null,
  primary key (user_id, recap_id, card_index)
);

-- So deleting a study log stays fast.
create index if not exists card_reviews_recap_id_idx
  on public.card_reviews (recap_id);

alter table public.card_reviews enable row level security;
revoke all on public.card_reviews from anon, authenticated;
grant select, insert, update on public.card_reviews to authenticated;

-- Only the owner, and only for cards from their own study logs.
drop policy if exists "Users manage their own card reviews" on public.card_reviews;
create policy "Users manage their own card reviews" on public.card_reviews
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.recaps
      where recaps.id = card_reviews.recap_id
        and recaps.user_id = (select auth.uid())
    )
  );

commit;
