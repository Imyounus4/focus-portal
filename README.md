# Focus Accountability Portal

Mobile-first multiplayer focus rooms with peer-synced timers and AI session recaps.

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

## Supabase setup

- Create the tables listed in `CLAUDE.md`.
- Under **Authentication → URL Configuration**, set the Site URL and add
  `<your-origin>/auth/callback` to the redirect URLs so email confirmation links work.
- With RLS enabled, signed-in users need to be able to:
  - `profiles`: select, and insert their own row (`id = auth.uid()`), unless a trigger creates it
  - `rooms`: select, and insert with `created_by = auth.uid()`

## Scripts

- `npm run dev`: local development
- `npm run lint`: ESLint
- `npm run build`: production build and type check
