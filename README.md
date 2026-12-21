# Sin Excusas

Android app for assigning and tracking household chores ("quehaceres") among the members of a home. Product specification: [`docs/SPEC.md`](./docs/SPEC.md). Account setup guide: [`docs/accounts-setup.md`](./docs/accounts-setup.md).

## Current repository state

This repository currently contains the **Phase 1 backend** (Supabase migrations, RPCs, RLS, Edge Function and database tests). The Expo app scaffold (Phase 0 task 01) will be added on top of this workspace.

## Environment

Create `.env` at the repository root (not tracked in Git) with the public Supabase config:

```env
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<publishable-or-anon-key>
```

See [`.env.example`](./.env.example). Never put the Supabase `service_role` key, the FCM service account key or `google-services.json` in the repository. `google-services.json` is kept locally at the repository root (git-ignored) and supplied out-of-band to EAS builds.

## Prerequisites

- Node.js LTS + npm
- Supabase CLI (installed as a dev dependency, `npx supabase ...`)
- Supabase account logged in locally (`npx supabase login`) and the development project linked (`npx supabase link --project-ref <ref>`)

## Scripts

```bash
npm run typecheck   # TypeScript check
npm run db:push     # Push migrations to the linked Supabase project
npm run test:db     # Run pgTAP database tests against the linked project
npm run db:types    # Regenerate src/types/database.ts from the linked project
```

## Backend overview

- Migrations live in `supabase/migrations/` (apply in filename order).
- Edge Function: `supabase/functions/send-push/` (daily reminders + swap notifications).
- Database tests: `supabase/tests/database/`.
- Full backend documentation, RPC catalogue, error codes, push deployment and security notes: [`docs/BACKEND.md`](./docs/BACKEND.md).
