# Focus Accountability Portal

Mobile-first multiplayer focus rooms with peer-synced timers and AI session recaps.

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
- Then run `supabase/migrations/20261231020000_pro_plan.sql`, which adds the free-plan limits and locks
  `is_pro` so only the server can change it.
- Under **Authentication → URL Configuration**, set the Site URL and add
  `<your-origin>/auth/callback` to the redirect URLs so email confirmation links work.

## Razorpay setup

- Set the Razorpay variables from `.env.example`. Start with test-mode keys.
- Add a webhook for `<your-origin>/api/webhooks/razorpay` with the `order.paid` and
  `payment.captured` events. Its secret goes in `RAZORPAY_WEBHOOK_SECRET`.
- Test and live mode have separate keys and webhooks, so set up both.

## Scripts

- `npm run dev`: local development
- `npm run lint`: ESLint
- `npm run build`: production build and type check
