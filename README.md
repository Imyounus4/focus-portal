# Focus Accountability Portal

A mobile-first focus timer for studying alone or in rooms with peer-synced timers, with AI flashcards and
quizzes from session notes. The solo timer works without an account.

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

## Supabase setup

- Run `supabase/migrations/20261230000000_private_rooms.sql` in the **SQL Editor**. It creates
  any missing tables, makes rooms private to their members, and adds the functions for joining,
  leaving, removing members and changing invite codes. It also **replaces all existing
  RLS policies** on `rooms`, `sessions`, `recaps` and `room_members`.
- Then run `supabase/migrations/20261231000000_live_timers.sql`, which turns on Realtime for
  `sessions` and allows one timer per person per room.
- Then run `supabase/migrations/20261231010000_live_recaps.sql`, which turns on Realtime for `recaps`.
- Then run `supabase/migrations/20261231030000_cat_house.sql`, which adds cats, daily targets and
  group sessions.
- Then run `supabase/migrations/20261231040000_study_kits.sql`, which adds flashcards and quizzes to
  `recaps`, and the free daily quiz limit. Run it before deploying: saving a quiz needs it.
- Then run `supabase/migrations/20261231050000_profile_page.sql`, which adds goals for the profile
  page. Run it before deploying: the profile page needs it.
- Then run `supabase/migrations/20261231060000_member_names.sql`, which adds first, last and preferred
  names and locks them once chosen. Run it before deploying: the names pop-up needs it.
- Then run `supabase/migrations/20261231070000_solo_sessions.sql`, which lets people save solo sessions
  without a room. Run it before deploying: saving a solo session needs it.
- If `20261231020000_pro_plan.sql` was ever run, also run
  `supabase/migrations/20261231080000_remove_recap_limit.sql` and
  `supabase/migrations/20261231100000_remove_room_limit.sql`, which remove its limits on saved sessions and rooms.
- Then run `supabase/migrations/20261231090000_delete_recaps.sql`, which lets people delete their own
  study logs. Run it before deploying: the Delete button needs it.
- Then run `supabase/migrations/20270101000000_card_reviews.sql`, which remembers when each flashcard
  should come back. Run it before deploying: the Study page's daily review needs it.
- Then run `supabase/migrations/20270102000000_reminders.sql`, which counts the cards that are ready
  and keeps which devices want daily reminders.
- Under **Authentication → URL Configuration**, set the Site URL and add
  `<your-origin>/auth/callback` to the redirect URLs so email confirmation links work.

## Daily reminders (optional)

Set the four reminder variables in `.env.example` on the server. `npx web-push generate-vapid-keys`
makes the key pair. `vercel.json` calls `/api/reminders` once a day.

## Scripts

- `npm run dev`: local development
- `npm run lint`: ESLint
- `npm run build`: production build and type check
