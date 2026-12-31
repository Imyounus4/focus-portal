-- Removes the Pro plan's limit of 5 saved sessions a day, for databases where
-- 20261231020000_pro_plan.sql was run early. It counted every session, even ones
-- saved without a quiz. The limit of 5 free quizzes a day stays: /api/quiz
-- checks it with quizzes_left_today().
-- Run in the Supabase SQL Editor. Safe to run more than once, and does nothing
-- where the limit was never added.

begin;

drop trigger if exists enforce_recap_limit on public.recaps;
drop function if exists public.enforce_recap_limit();
drop function if exists public.recaps_left_today();

commit;
