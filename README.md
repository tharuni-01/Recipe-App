# Recipes — personal cookbook PWA

Next.js 16 (App Router) + Supabase. Phone-first, single-user, synced across devices.
See `../CONTEXT.md` for the domain language, `../docs/recipe-app-PRD.md` for the PRD,
and `../docs/adr/` for decisions.

## Issue 1 — walking skeleton (this slice)

A logged-in, synced, empty collection: log in once, see an (empty) recipe list on phone
and laptop, installable as a PWA. **This slice is HITL** — it needs you to create the
Supabase project and provide its keys (steps below).

## Setup (the human-in-the-loop parts)

1. **Create a Supabase project** at https://supabase.com/dashboard.
2. **Run the schema:** open SQL Editor, paste `supabase/schema.sql`, run it.
3. **Get your keys:** Project Settings → API. Copy the Project URL and the publishable
   (anon) key.
4. **Fill `.env.local`** (already created from `.env.local.example`):
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<your-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<your-publishable-anon-key>
   ```
5. **Configure auth redirect:** Supabase → Authentication → URL Configuration → add
   `http://localhost:3000/**` (and your deployed URL later) to the redirect allow-list.
   Email auth (magic link) is on by default.

## Run

```bash
npm run dev
```

Open http://localhost:3000 → you'll be redirected to `/login` → enter your email →
click the magic link → land on your (empty) collection.

## Deploy (pick a target)

Vercel is the path of least resistance: import the repo, set the two env vars, deploy,
then add the deployed URL to Supabase's redirect allow-list. Open it on your phone and
"Add to Home Screen" to install the PWA.

## What's next

Issue 2 (Manual entry) in `../docs/recipe-app-issues.md`.
