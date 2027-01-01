# Focus Accountability Portal — Project Rules

## Overview
A mobile-first solo and multiplayer focus/study accountability web app (PWA). Users join shared rooms, run live peer-synced timers, add notes or a photo after a session, and get AI flashcards and a quiz + weekly streaks. The home page is a solo timer that needs no account. A calm, flat, cat-themed design in sage green.

## Tech Stack
- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS (mobile-first, clean dark/light UI, large tap targets for iOS/iPadOS)
- **Database, Auth & Realtime:** Supabase (`@supabase/supabase-js` and `@supabase/ssr`)
- **AI Engine:** Google Gemini API (`@google/genai`) using model `gemini-3.5-flash-lite` (text and image input)
- **Hosting:** Vercel (auto-deploy from `main`)

## Architecture Rules (Critical)
1. **Never broadcast ticking seconds.** For multiplayer timers, only write `status` (`running`, `paused`, `stopped`), `started_at` (ISO timestamp), and `accumulated_seconds` (integer) to the `sessions` table in Supabase.
2. **Client-side elapsed calculation.** Each browser computes the displayed timer locally every second using:
   - If `running`: `accumulated_seconds + floor((Date.now() - new Date(started_at).getTime()) / 1000)`
   - If `paused` or `stopped`: `accumulated_seconds`
3. **Server-side AI calls only.** Never expose `GEMINI_API_KEY` to the client. All Gemini calls must go through Next.js API routes (e.g., `/api/quiz`). A user's own key (BYOK) lives only in their `localStorage` as `user_gemini_api_key` and is sent in the `x-gemini-api-key` header. Never save it to Supabase or log it. When it is present, the request uses the user's own quota. Otherwise the server's `GEMINI_API_KEY` is used, only for Pro users or those under the free daily limit.
4. **Supabase Realtime.** Subscribe to `postgres_changes` on `public.sessions` and `public.recaps` filtered by `room_id` to keep peer timers and shared feeds synced in real time.

## Solo Timer and Navigation
- `/` is the solo timer (`components/SoloTimer.tsx`) and works signed out. Stopwatch, 25 min, 50 min or custom. State lives only in `localStorage` as `solo_timer_state` (`status`, `started_at`, `accumulated_seconds`, `target_minutes`, `note`, `round`, `banked_seconds`, `break_started_at`), using the elapsed-time rule above. A countdown stops counting at its end. This is separate from the `solo` group session mode.
- **Rounds:** when a countdown ends it offers a break (5 minutes, or 10 after more than 30), then the next round, which the person starts. Time from earlier rounds is in `banked_seconds` and is saved as one session. On a break `status` is `paused` and `break_started_at` is set.
- "What are you working on?" is optional, shows only before starting, and fills in the note at the end.
- **Offline:** `public/sw.js` saves `/offline` (the same timer, without Finish) and its files, and shows it when a page can't load. It is only on in production. `NEXT_PUBLIC_BUILD_ID` in `next.config.ts` gives each deploy a fresh copy. It never saves pages with personal data. Nothing reloads by itself, as that would interrupt a session.
- Finishing opens `RecapModal` with `roomId={null}`. Signed-out people can make a quiz only with their own key, and it isn't saved.
- **Focus view:** while the solo timer runs, only the cat in its ring, the time, Pause and the sound buttons show. Everything else comes back on pause or when time's up. Keep new things out of it. `SoloTimer` renders `MainNav` itself so it can hide it.
- While it runs, the screen stays awake (`useWakeLock`) and the tab shows the time (`useTabTitle`). A countdown ends with a chime (`useChime`), booked ahead on the sound clock because background tabs slow page timers. It can't play on a locked phone.
- `MainNav` (Timer, Groups, Study, Settings) is on `/`, the dashboard, Study, profile and rooms. It is a bar at the bottom of phones and a pill at the top of wider screens. `globals.css` keeps pages clear of the bar.
- `/welcome` introduces the app and works signed out. The app still opens on the timer. Don't put made-up user numbers on it.
- The installed app opens on `/` (`start_url` in `public/manifest.json`). Keep the manifest `id` as `/dashboard`: it only identifies the app, and changing it would make existing installs count as a different app.
- **"From Friends"** in `RecapFeed` is off on every visit: only the user's own study logs show. It is a viewing choice, not a permission: room members can still read each other's recaps.

## Database Tables
- `profiles`: `id` (uuid, PK -> auth.users), `display_name` (text), `avatar_url` (text), `is_pro` (boolean), `created_at` (timestamptz)
- `rooms`: `id` (uuid, PK), `name` (text), `invite_code` (text, unique), `created_by` (uuid), `created_at` (timestamptz)
- `room_members`: `room_id` (uuid), `user_id` (uuid), `joined_at` (timestamptz), PK (`room_id`, `user_id`). Rooms are private: RLS on `rooms`, `sessions` and `recaps` requires membership, and users join only through the `join_room(code)` function. Membership and code changes also go through functions: `leave_room`, `remove_room_member` (also changes the code) and `change_invite_code`. `rooms.created_by` is the current owner and passes to the longest-standing member when the owner leaves.
- `sessions`: `id` (uuid, PK), `room_id` (uuid), `user_id` (uuid), `status` (`running`|`paused`|`stopped`), `started_at` (timestamptz), `accumulated_seconds` (int), `updated_at` (timestamptz, set by a database trigger). Unique on (`room_id`, `user_id`).
- `recaps`: `id` (uuid, PK), `room_id` (uuid, null for a solo session, which only its owner can read), `user_id` (uuid), `duration_minutes` (int), `raw_note` (text), `ai_summary` (text), `focus_tag` (text), `study_kit` (jsonb, null for plain recaps), `used_own_key` (boolean), `created_at` (timestamptz). `ai_summary` is only on older recaps. Always read `study_kit` through `parseStudyKit()`. `quizzes_left_today()` counts free quizzes (5 a day, null for Pro), leaving out those made with a user's own key. Users can delete their own recaps. `deleted_free_quizzes` remembers when deleted free quizzes were made, so deleting doesn't give a free quiz back.
- `cats`: `user_id` (uuid, PK), `coat`, `accessory`. Roommates can read it.
- `daily_targets`: `user_id` (uuid, PK), `minutes` (int). Only its owner can read it.
- `goals`: `user_id` (uuid, PK), `title`, `target_date` (date), `started_at`. One per person, and only its owner can read it.
- `card_reviews`: PK (`user_id`, `recap_id`, `card_index`), `box`, `due_on` (date). When each flashcard comes back. Only its owner can read it. `card_index` is the position after `parseStudyKit()`.
- `push_subscriptions`: `endpoint` (text, PK), `user_id`, `p256dh`, `auth`. One per device with reminders on. Users can read and delete their own, and add one only through `save_push_subscription()`. `cards_due(today, person)` counts flashcards that are ready, for the Study tab and the reminders. It must match `dueCards()` in `lib/review.ts`: the latest 100 quizzes, up to 6 cards each.
- `member_names`: `user_id` (uuid, PK), `first_name`, `last_name`, `preferred_name`, `preferred_key` (unique, ignores capitals and invisible characters). Only its owner can read it. Set once through `set_my_names()`, which also copies the preferred name to `profiles.display_name`, the name roommates see. The owner wants names locked: users can't update `profiles` at all, and can insert only `id`. `NamesGate` shows the pop-up on the home page, dashboard, profile and rooms until names are chosen.
- `group_sessions`: `room_id` (uuid, PK), `id`, `mode` (`together`|`solo`), `goal_minutes`, `break_minutes`, `ended_at`, `updated_at`. One row per room, replaced by the next session.
- `group_participants`: PK (`room_id`, `user_id`), `session_id`, `base_seconds`, `break_seconds`, `paused_at`, `outcome` (`active`|`done`|`left`|`removed`), `updated_at`. Rows whose `session_id` isn't the current one are old. Both group tables are read-only to users: changes go through `start_group_session`, `join_group_session`, `leave_group_session` and `end_group_session`, and a trigger on `sessions` tracks breaks and early finishes.

## Cat House
- The cat never runs away. When someone finishes early or goes over their break, it looks sad with 💔 in its thought cloud. It cheers up when they join again, or reach the goal.
- `together`: one shared cat (Mochi) reacts for everyone, without saying who left. `solo`: only that person's own cat reacts.
- The rules are pure functions in `lib/group-session.ts`, `lib/cat-mood.ts` and `lib/cat-speech.ts`. Cat moods are derived in the browser, never stored.
- The cat is one flat SVG shape with a tiny face (`components/cat/`), on a plain background. The owner chose this ("Soft") over the earlier 3D cat and detailed room, so don't bring those, the graphics modes or Tilt back. Only CSS moves it, and it stays still with Reduce Motion.
- `COAT_COLORS` sets each coat. Check that new ones show up on white cards and at night.
- The cat never leaves. Don't add a "ran away" mood: use `sad` with 💔.
- `/cat-preview` (not linked, no sign-in) shows every mood with sample people.
- Accessories unlock by best streak (`lib/cats.ts`). This is only checked in the browser.
- Colours are tokens in `app/globals.css`, with day and night versions that follow the device. The owner chose this palette ("Sage"). Use the `panel` utility or `card` for panels. No gradients, blur or shadows. The app icon is a cat in a timer ring, in the same green.
- Sounds are generated in the browser (`lib/cat-sounds.ts`) and must start from a tap.

## Environment Variables Required
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `GEMINI_API_KEY` (server only)
- For daily reminders only. Without them the switch in Settings is hidden:
  - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (a pair. Changing it stops reminders on every device until turned on again)
  - `CRON_SECRET` (server only)
  - `SUPABASE_SERVICE_ROLE_KEY` (server only). PR #6 needs it too.

## Workflow
- Keep components small, modular, and strictly typed.
- Always keep `public/manifest.json` and the Apple touch metadata in `app/layout.tsx` so the app installs cleanly as an iOS/iPadOS Home Screen PWA.
- After making changes, verify there are no TypeScript or Next.js build errors (`npm run build`).

## Study Kits
- `RecapModal` sends a note, a photo, or both to `/api/quiz`. `lib/compress-image.ts` shrinks photos in the browser first (1200px wide, JPEG 0.7). Photos are never saved.
- The pop-up shows only the note, "Save" and "Save & Make a Quiz". The photo, own key and "Don't Save" are under "More".
- "Save" always shows for signed-in people. It inserts a plain recap directly, so a session is never lost when the AI fails or the limit is reached.
- Without a key and over the limit, the API returns 403 `byok_or_upgrade_required`.
- `FREE_DAILY_QUIZZES` in `lib/recap.ts` must match `quizzes_left_today()` in the database.

## Study Page
- `/study` shows the goal as a countdown, flashcards to review today, and every quiz grouped by `focus_tag`. It reads the latest 100 quizzes.
- Review rules are pure functions in `lib/review.ts`. A remembered card comes back after 3, 7, 16, then 35 days. A forgotten one comes back tomorrow. Days follow the browser's clock.
- It also has "This week" (`lib/week.ts`) and the study logs, which load when opened. Deleting a log there updates the rest of the page.
- Call `announceCardsChanged()` after anything that changes how many cards are ready, so the number on the Study tab updates.
- **Daily reminder:** `vercel.json` calls `/api/reminders` at 13:00 UTC (18:30 in India). Vercel's free plan may run it up to an hour late. It only messages people with cards ready, and only contacts known push services. Signing out turns it off on that device.
- If `card_reviews` can't be read, the quizzes still show.

## Working With the Owner
- The owner isn't a developer. Use plain language and exact click-by-click steps.
- They run SQL by hand in Supabase (SQL Editor → New query → paste → Run) before merging. Put each database change in a new file in `supabase/migrations/` that is safe to run twice, and send them the SQL.
- They merge pull requests themselves. Ask before opening a new one.
- This repo is public. Never put keys or personal details in it.
- If a pasted spec clashes with an earlier decision here, keep the decision and say so. Specs have listed `ran_away` again after the owner chose `sad` with 💔. A later one put the study kit in `ai_summary`, named `/api/recap` and asked for a dark-only design: keep `study_kit`, `/api/quiz`, and day and night colours.

## Lessons
- The live database was partly set up by hand, so it can be stricter than the migrations. `recaps.ai_summary` was `not null` there, which broke saving quizzes. Don't assume a column is optional.
- An unexplained refusal on the live site can come from SQL that was run early. Ask for the error code, and list the triggers on the table before guessing.
- Not yet confirmed on a real iPhone or iPad: sounds, the chime, the screen staying awake, reminders, and opening offline.

## Plan
The owner approved all nine on 1 January 2027, in this order. All are built, in the pull request that follows #15.
- [x] 1. Finish pop-up: note, Save and Save & Make a Quiz. Everything else goes under "More".
- [x] 2. Optional "What are you working on?" before a solo session, which fills in the note.
- [x] 3. Shorter Groups page: rooms first, one card for today and stats, one "Add a Room" button. The cat's wardrobe is only on the profile.
- [x] 4. Study logs move from the home page to the Study page.
- [x] 5. Breaks after a solo countdown, then the next round.
- [x] 6. Number of cards ready on the Study tab.
- [x] 7. This week: seven bars and the top topics, on the Study page.
- [x] 8. Daily phone reminder when cards are ready.
- [x] 9. Solo timer that opens without internet.

Left out on purpose: chat, more badges, more themes, a to-do list, past papers and made-up user numbers.

## Status (1 January 2027)
- PR #7 (cat house, group sessions, graphics modes, 3D Mochi, photo quizzes) is merged and live.
- **On hold: PR #6 (Pro plan, Razorpay payments).** The owner confirmed this again on 31 December. **It is open on `claude/magical-fermat-j8yodr`. Don't merge it or run `20261231020000_pro_plan.sql` yet.** The owner has a problem on their side with it, so wait until they say it's sorted. Then:
  1. Merge `main` into it. Conflicts: `CLAUDE.md`, `README.md`, `app/api/recap/route.ts`, `app/dashboard/page.tsx`, `app/layout.tsx`, `app/page.tsx`, `components/RecapModal.tsx`, `components/RoomTimers.tsx`, `components/peer-card.tsx`, `middleware.ts`, `types/database.ts`, `utils/supabase/middleware.ts`. `main` deleted `app/api/recap/route.ts`, and it should stay deleted.
  2. Fix its daily limit. The `enforce_recap_limit` trigger counts every recap, so it would block people using their own key and people saving without a quiz. Only quizzes on the app's key should count, as `quizzes_left_today()` does. Drop `recaps_left_today()`. Take both out of `20261231020000_pro_plan.sql`, or running it again brings the limit back.
  3. Remove its `grant insert` and `grant update` on `profiles` in `20261231020000_pro_plan.sql`. They would let people change their locked name.
  4. Bring back its room limit only when the plan launches, and show a clear message when someone reaches it.
  5. Show its upgrade option when the API returns `byok_or_upgrade_required`.
- PRs #9 to #12 are merged and live: profile page with goal and cat, names pop-up, solo timer, "From Friends", clearer save errors, and deleting study logs. The owner confirmed on the live site that saving, deleting and creating a second room work.
- **`20261231020000_pro_plan.sql` was run early on the live database.** Its limits blocked solo saves (code P0001) and second rooms. `20261231080000_remove_recap_limit.sql` and `20261231100000_remove_room_limit.sql` removed them. The owner wants no room limit until the Pro plan launches.
- PRs #14 and #15 are merged and live: focus view, chime, bottom menu, Study page, `/welcome`, Sage colours, Soft cat and the new app icon. The owner has run `20270101000000_card_reviews.sql`.
- The owner needs to run `20270102000000_reminders.sql`, and add the four reminder settings in Vercel.
- Not yet confirmed live: a deleted group log disappearing from a roommate's screen without a refresh.
- **On hold: Strict Focus Mode.** It doesn't exist yet. Ask the owner what it should do before building it.
