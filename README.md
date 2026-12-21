# Sin Excusas

Android app to assign and track household chores ("quehaceres") among the members of a home. The app is built with React Native + Expo (Expo Router, TypeScript strict) and Supabase (Postgres, Auth, RLS, Edge Functions, Realtime).

- Product specification: [`docs/SPEC.md`](./docs/SPEC.md) (Spanish)
- Backend documentation: [`docs/BACKEND.md`](./docs/BACKEND.md)
- Manual account setup: [`docs/accounts-setup.md`](./docs/accounts-setup.md) (Spanish)
- Implementation baseline: [`docs/baseline/tasks.md`](./docs/baseline/tasks.md)

## Requirements

- Node.js LTS + npm
- A Supabase project (development and production)
- Expo account + EAS CLI (`npx eas-cli@latest ...`) for development/production builds
- Android 8.0+ physical device (Expo Go is **not supported**: this project requires a development build)

## Environment variables

Create `.env` at the repository root (ignored by Git):

```env
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<publishable-or-anon-key>
```

See [`.env.example`](./.env.example). Only the public Supabase URL and publishable key belong in `EXPO_PUBLIC_*` variables. Never commit `.env`, `google-services.json`, service-role keys or FCM service account keys.

`google-services.json` stays locally at the repository root (git-ignored) and is supplied out-of-band to EAS builds as a file environment variable.

## Scripts

| Command | Purpose |
|---|---|
| `npm start` | Start Metro for the development build (`expo start --dev-client`) |
| `npm run android` | Start Metro and open on Android |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run lint` | ESLint via `expo lint` |
| `npm test` | Jest unit tests |
| `npm run db:push` | Push Supabase migrations to the linked project |
| `npm run db:types` | Regenerate `src/types/database.ts` from the linked project |
| `npm run test:db` | pgTAP database tests against the linked project (requires Docker or `psql`/`pg_prove`) |

## EAS builds

`eas.json` defines `development`, `preview` and `production` profiles, all producing APKs for Android (internal distribution; no Play Store).

```bash
npx eas-cli@latest build -p android --profile development
npx eas-cli@latest build -p android --profile preview
npx eas-cli@latest build -p android --profile production
```

## Backend workflow

```bash
npx supabase login
npx supabase link --project-ref <dev-project-ref>
npm run db:push
npm run db:types
npm run test:db
```

See [`docs/BACKEND.md`](./docs/BACKEND.md) for the schema, RLS, RPC catalogue, error codes, push/Edge Function setup and cron jobs.

## Project structure

```text
src/
  app/          # Expo Router routes (thin screens)
  components/   # reusable presentational components
  features/     # feature modules (api, types, hooks, components, utils, lib)
  hooks/        # generic reusable hooks
  lib/          # framework-agnostic helpers (supabase client, business dates, errors)
  providers/    # auth, query client, notification providers
  constants/    # theme tokens, query keys, app config
  i18n/         # Spanish UI copy
  types/        # generated Supabase types + domain *.types.ts files
  utils/        # shared formatting/transformation *.utils.ts helpers
supabase/
  migrations/   # versioned SQL migrations
  functions/    # Edge Functions (send-push)
  tests/        # pgTAP database test suite
```
