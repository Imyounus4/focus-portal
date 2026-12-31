-- Study kits: flashcards and a quiz made from someone's session notes.
-- Run in the Supabase SQL Editor after 20261231030000_cat_house.sql.
-- Safe to run more than once. Existing recaps are left as they are.

begin;

alter table public.recaps
  -- {"flashcards": [...], "quiz": [...]}, or null for a plain recap.
  add column if not exists study_kit jsonb,
  -- True when the person's own Gemini key paid for it. The key is never stored.
  add column if not exists used_own_key boolean not null default false;

-- Some databases were set up with these required. Quiz recaps have no summary,
-- and recaps saved without a quiz have neither.
alter table public.recaps
  alter column ai_summary drop not null,
  alter column focus_tag drop not null;

-- Quizzes the signed-in user has left today on the app's own Gemini key, or null
-- if unlimited. Days start at midnight in India. This sees every recap, including
-- those from rooms they have left, so leaving a room doesn't reset the count.
-- The limit matches FREE_DAILY_QUIZZES in lib/recap.ts.
create or replace function public.quizzes_left_today()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.is_pro
    ) then null
    else greatest(0, 5 - (
      select count(*)
      from public.recaps r
      where r.user_id = auth.uid()
        and r.study_kit is not null
        and not r.used_own_key
        and r.created_at >= date_trunc('day', now() at time zone 'Asia/Kolkata')
          at time zone 'Asia/Kolkata'
    ))::integer
  end;
$$;

revoke execute on function public.quizzes_left_today() from public, anon;
grant execute on function public.quizzes_left_today() to authenticated;

commit;
