# Focus Accountability Portal — Project Rules

## Overview
A mobile-first multiplayer focus/study accountability web app (PWA). Users join shared rooms, run live peer-synced timers, drop messy post-session notes, and get clean AI summaries + weekly streaks.

## Tech Stack
- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS (mobile-first, clean dark/light UI, large tap targets for iOS/iPadOS)
- **Database, Auth & Realtime:** Supabase (`@supabase/supabase-js` and `@supabase/ssr`)
- **AI Engine:** Google Gemini API (`@google/genai`) using model `gemini-3.5-flash-lite`
- **Hosting:** Vercel (auto-deploy from `main`)

## Architecture Rules (Critical)
1. **Never broadcast ticking seconds.** For multiplayer timers, only write `status` (`running`, `paused`, `stopped`), `started_at` (ISO timestamp), and `accumulated_seconds` (integer) to the `sessions` table in Supabase.
2. **Client-side elapsed calculation.** Each browser computes the displayed timer locally every second using:
   - If `running`: `accumulated_seconds + floor((Date.now() - new Date(started_at).getTime()) / 1000)`
   - If `paused` or `stopped`: `accumulated_seconds`
3. **Server-side AI calls only.** Never expose `GEMINI_API_KEY` to the client. All Gemini calls must go through Next.js API routes (e.g., `/api/recap`).
4. **Supabase Realtime.** Subscribe to `postgres_changes` on `public.sessions` filtered by `room_id` to keep peer timers synced in real time.

## Database Tables
- `profiles`: `id` (uuid, PK -> auth.users), `display_name` (text), `avatar_url` (text), `is_pro` (boolean), `created_at` (timestamptz)
- `rooms`: `id` (uuid, PK), `name` (text), `invite_code` (text, unique), `created_by` (uuid), `created_at` (timestamptz)
- `room_members`: `room_id` (uuid), `user_id` (uuid), `joined_at` (timestamptz), PK (`room_id`, `user_id`). Rooms are private: RLS on `rooms`, `sessions` and `recaps` requires membership, and users join only through the `join_room(code)` function. Membership and code changes also go through functions: `leave_room`, `remove_room_member` (also changes the code) and `change_invite_code`. `rooms.created_by` is the current owner and passes to the longest-standing member when the owner leaves.
- `sessions`: `id` (uuid, PK), `room_id` (uuid), `user_id` (uuid), `status` (`running`|`paused`|`stopped`), `started_at` (timestamptz), `accumulated_seconds` (int), `updated_at` (timestamptz, set by a database trigger). Unique on (`room_id`, `user_id`).
- `recaps`: `id` (uuid, PK), `room_id` (uuid), `user_id` (uuid), `duration_minutes` (int), `raw_note` (text), `ai_summary` (text), `focus_tag` (text), `created_at` (timestamptz)
- `payment_events`: `event_id` (text, PK), `event_type`, `payment_id`, `order_id`, `user_id`, `amount`, `created_at`. Written by the Razorpay webhook; no user access.
- Free plan: 1 owned room and 5 recaps per day (India time), enforced by triggers that raise `upgrade_required`. `profiles.is_pro` can only be changed by the service role.

## Environment Variables Required
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `GEMINI_API_KEY`
- `RAZORPAY_KEY_ID`, `NEXT_PUBLIC_RAZORPAY_KEY_ID` (the same value)
- `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- `NEXT_PUBLIC_FEEDBACK_URL` (optional)

## Workflow
- Keep components small, modular, and strictly typed.
- Always include a `public/manifest.json` so the app installs cleanly as an iOS/iPadOS Home Screen PWA.
- After making changes, verify there are no TypeScript or Next.js build errors (`npm run build`).

## Project Memory
Carried over from earlier sessions. Update this when something here changes. This repo is public: never put keys or personal details here.

### Status (31 Dec 2026)
- Live on Vercel (PRs #1-#5): auth, private rooms, live timers, AI recaps, streaks, leaderboard, PWA polish.
- PR #6 (Pro plan, Razorpay, pricing page, share previews): open when this was written. Check whether it has merged.
- The Gemini key works in production. No real Razorpay payment has been made yet, not even in test mode.

### Migrations
The owner pastes each file from `supabase/migrations/` into the Supabase SQL Editor by hand, in filename order, before merging the PR that needs it. Claude can't see whether one has run, so ask. Put new database changes in a new file, safe to run twice.

### Decisions
- Pro is a one-time ₹199 payment with no expiry, not a subscription. The price lives only in `lib/plans.ts`.
- The Razorpay webhook returns 500 when a valid payment can't be saved, so Razorpay retries. Don't change it to always return 200.
- The daily recap limit resets at midnight India time.
- Removing a member also changes the invite code, so they can't rejoin with the old one.
- "Finish Session" pauses the timer. It resets only after the recap is saved or skipped.
- Streaks are calculated in the browser, because the server runs on UTC. Only saved recaps count.
- Raw notes are visible to everyone in the room, and the form says so.
- `middleware.ts` keeps its name although Next.js 16 prefers `proxy.ts`. The build warning is expected.

### Next steps
- Buy Pro once in Razorpay test mode, then set up live-mode keys and a separate live webhook.
- Terms, privacy, refund and contact pages. Offered to the owner, not started.
- Known gaps: refunds don't remove Pro automatically, and someone who joins or leaves while idle appears only after a refresh.

### Working with the owner
- Explain things in plain language, with exact click-by-click steps for Supabase, Vercel and Razorpay.
- Send new SQL files in the chat, and say clearly what to do before merging.
