# Sin Excusas

Android app to assign and track household chores ("quehaceres") among the members of a home. The app is built with React Native + Expo (Expo Router, TypeScript strict) and Supabase (Postgres, Auth, RLS, Edge Functions, Realtime).

- Product specification: [`docs/SPEC.md`](./docs/SPEC.md) (Spanish)
- Backend documentation: [`docs/BACKEND.md`](./docs/BACKEND.md)
- Push notification manual testing: [`docs/PUSH_TESTING.md`](./docs/PUSH_TESTING.md)
- Manual account setup: [`docs/accounts-setup.md`](./docs/accounts-setup.md) (Spanish)
- Implementation baseline: [`docs/baseline/tasks.md`](./docs/baseline/tasks.md)

## Features (v1)

- Google Sign-In only (Supabase OAuth PKCE) with encrypted session storage.
- Household onboarding: create a household or join with an 8-character invite code.
- **Hoy**: the member's own tasks for the current business day in `America/Bogota`, complete/uncomplete actions, overdue read-only reminders, next 7 days and swap entry points.
- **Calendario**: weekly and monthly household calendar with status/swapped indicators, day detail, completion/un-completion according to role, and admin occurrence overrides (reassign/delete). Navigation is bounded to the generation window (current month + next two months).
- **Intercambios**: proposal wizard (own occurrence → member → eligible occurrence of the same task), received/sent inbox, request detail with accept/reject/cancel and revalidation handling.
- **Administrar** (admin only): task catalog (create/rename/archive with consequences), recurring/one-off assignments with conflict dates, and household administration (members, expel with conflict details, invite code copy/share/regenerate, daily reminder hour).
- **Hoy / Calendario / Historial**: completion history per member and week/month period with compliance percentages and occurrence detail.
- Push notifications: contextual permission, Android channels (`reminders`, `swaps`), Expo push token registration/unregistration, foreground presentation, and tap navigation to Today or swap detail.
- **Ajustes**: profile, household, read-only members list, history link, notification status and sign-out.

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

### Production environment (v1)

- **Supabase production project:** `sin-excusas-prod` (`eummcytuiuaehrgjfhxw`, East US, free plan), URL `https://eummcytuiuaehrgjfhxw.supabase.co`. The production publishable key lives only in the EAS `production` environment variables; local `.env` remains pointed at the dev project.
- **Google OAuth:** kept in **Testing** (External) with only the basic identity scopes (`openid`, `userinfo.email`, `userinfo.profile`) and the household Google accounts added as test users. Production callback URL `https://eummcytuiuaehrgjfhxw.supabase.co/auth/v1/callback`; Supabase redirect URL `sinexcusas://auth-callback`.
- **Backend:** the 10 migrations, `send-push` Edge Function, `PUSH_CRON_SECRET`/Vault secrets, `pg_cron` jobs, RLS and explicit grants are deployed/verified on the production project.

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

## Builds and release

`eas.json` defines `development`, `preview` and `production` profiles, all producing APKs for Android (internal distribution; no Play Store).

```bash
npx eas-cli@latest build -p android --profile development
npx eas-cli@latest build -p android --profile preview
npx eas-cli@latest build -p android --profile production
```

- **Native changes require a new build.** Branding assets (`app.json` icons/splash/notification icon) and native modules (`expo-notifications`, `expo-clipboard`) do not take effect via Metro reload alone; rebuild the development client (and later the production APK).
- `google-services.json` must be present locally and configured as the `GOOGLE_SERVICES_JSON` EAS environment/file variable for cloud builds; it is never committed.
- Production release: link/apply migrations to the production Supabase project, configure production `EXPO_PUBLIC_*` env vars in EAS, build the `production` APK and distribute the APK link manually to the household. After installing, accept notification permission on each device and verify push delivery with [`docs/PUSH_TESTING.md`](./docs/PUSH_TESTING.md).

### Release, rollback and operations checklist

- **Version bump:** update `expo.version` (patch) and increment `expo.android.versionCode` in `app.json` before every new production APK; keep the published APK link and checksum with the version notes.
- **Apply schema changes:** link the CLI to the production project (`npx supabase link --project-ref <prod-ref>`), run `npm run db:push`, then verify migrations with `npx supabase migration list --linked`. Migrations are forward-only: fix mistakes with a new compensating migration, never by editing the production schema in the dashboard.
- **Deploy the push function:** `npx supabase functions deploy send-push --no-verify-jwt`; confirm secrets with `npx supabase secrets set PUSH_CRON_SECRET=<new-secret>` and update Vault entries `send_push_url` / `send_push_secret` to the production project URL and the same secret. Verify the two `pg_cron` jobs exist and a manual invocation returns `200`/`401` as expected.
- **Update EAS env vars:** set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` for the `production` environment to the **production** project values before building; confirm the build does not point to development. Production credentials arrive from EAS credentials (FCM V1) and the environment/file variable `GOOGLE_SERVICES_JSON`.
- **Rollback basics:** publish a new APK with an incremented `versionCode` (Android does not reliably downgrade in place), redeploy the previous `send-push` code if needed, and revert data/schema changes with a forward migration or SQL repair. Restore public environment variables in EAS and rebuild if a bad config is detected.
- **Manual backups (Free tier has no automated backups):** periodically export a SQL dump from the Supabase dashboard (**Database → Backups/Export**) or run `pg_dump` with a locally stored connection string (never commit it or paste it in chat). Keep the dump outside the repo and verify it can be restored into a throwaway project before relying on it.
- **Free tier pause:** Supabase pauses free projects after 7 days without activity. Daily household use normally prevents this; if paused, restore it from the Supabase dashboard and confirm cron jobs and push notifications resume.

## Backend workflow

```bash
npx supabase login
npx supabase link --project-ref <dev-project-ref>
npm run db:push
npm run db:types
npm run test:db
```

See [`docs/BACKEND.md`](./docs/BACKEND.md) for the schema, RLS, RPC catalogue, error codes, push/Edge Function setup and cron jobs.

## Architecture summary

- **Server is the source of truth:** RLS, unique constraints and `security definer` RPCs enforce every business rule; the app maps stable error codes to Spanish copy in `src/i18n/es.ts`.
- **Feature modules (`src/features/<feature>/`):** `api.ts` is the only Supabase boundary; types live in `types/*.types.ts`; TanStack Query hooks live in `hooks/`; pure business helpers in `lib/`; presentation helpers in `utils/`; UI in `components/`.
- **State/data:** TanStack Query caches server state, mutations invalidate related views (`src/lib/query-invalidation.ts`), and Supabase Realtime invalidates the household scope on table changes (`src/providers/realtime-provider.tsx`).
- **Dates:** all business dates are `YYYY-MM-DD` values evaluated in `America/Bogota` through `src/lib/dates.ts`; device timezone is never used for business logic.
- **Theming:** light theme only; design tokens in `src/constants/theme.ts` and Spanish UI copy in `src/i18n/es.ts` (no scattered user-facing strings).

## Project structure

```text
src/
  app/          # Expo Router routes (thin screens)
  components/   # reusable presentational components (ui/)
  features/     # auth, household, members, tasks, assignments, occurrences,
                # calendar, swaps, notifications, history, settings
  hooks/        # generic reusable hooks (e.g. business date)
  lib/          # framework-agnostic helpers (supabase client, dates, errors, invalidation)
  providers/    # auth, household, query, realtime, notifications
  constants/    # theme tokens, query keys, app config
  i18n/         # Spanish UI copy
  types/        # generated Supabase types + domain *.types.ts files
  utils/        # shared formatting/transformation *.utils.ts helpers
supabase/
  migrations/   # versioned SQL migrations
  functions/    # Edge Functions (send-push)
  tests/        # pgTAP database test suite
```
