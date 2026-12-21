# 26 — Production environment and APK release

- **Phase:** 4 — Quality
- **Depends on:** 25
- **Spec:** §3.5, §8.1, §8.2, §8.3
- **User action required:** yes (create the production Supabase project, configure Google OAuth for it, install the final APK on household phones)

## Goal

Move from the development environment to a clean production setup: a production Supabase project with the final schema/functions/cron, production EAS environment variables and credentials, and a signed production APK distributed directly to the household.

## Scope

### Production Supabase project (user-assisted)

- [ ] Give the user step-by-step instructions to create a second free Supabase project named `sin-excusas-prod` (same region; card not required), save its DB password, and share only the project URL/ref and publishable key (never the DB password or secret key).
- [ ] Google OAuth for production:
  - In Google Cloud, add the production callback URL `https://<prod-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI on the existing Web OAuth client (keep the dev one too).
  - In the production Supabase project: enable the Google provider with the same Client ID/Secret, and add `sinexcusas://auth-callback` to Authentication → URL Configuration → Redirect URLs.
  - Decide with the user: keep the OAuth consent screen in Testing with all household emails as test users, or publish the app (only basic scopes; no verification required) so any Google account can sign in. Document the choice.
- [ ] Apply all migrations to the production project (link/push with the Supabase CLI, or the documented alternative). Do **not** copy dev data; production starts clean (no test households/users).
- [ ] Deploy the `send-push` Edge Function to production and set its secrets (`supabase secrets set ...`); confirm the function rejects unauthorized calls.
- [ ] Verify required extensions (`pg_cron`, `pg_net`, `pgcrypto` etc.) and that cron jobs exist in production with the **production** project URL/secret; run a manual invocation to confirm scheduling works.
- [ ] Confirm RLS is enabled on every table and grants match dev (query check or the test suite against prod with throwaway test data cleaned up afterwards).

### App release build

- [ ] Configure EAS environment variables for the `production` profile with the **production** Supabase URL and publishable key (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`).
- [ ] Confirm `google-services.json` (same Firebase project) and the FCM V1 credentials are attached for the production Android build, and that the notification icon/color and all `app.json` config are final.
- [ ] Set final app version (`version: "1.0.0"`, Android `versionCode: 1`) and build the production APK: `npx eas-cli@latest build -p android --profile production`. Wait for completion; download the APK artifact/link.
- [ ] Give the user the APK link and installation instructions for the household phones (allow install from unknown sources). Keep the APK in a safe place for sharing via WhatsApp/Drive/email, and record its checksum/version.
- [ ] Smoke test on a real device against production: Google sign-in (with a test user), create household, invite code join with a second account, create tasks/assignments, complete a task, a swap, a reminder push and a swap push; verify the production database receives the expected rows and no dev URL is used.

### Operations notes

- [ ] Document the release and rollback basics in the README (how to build a new versionCode, apply migrations, redeploy functions, update env vars) and the manual backup routine for the free tier (e.g., periodic `pg_dump`/SQL export stored safely; production is clean and has no automated backups).
- [ ] Reminder for the user: free Supabase projects pause after 7 days without activity; daily household use avoids it, and it can be restored from the dashboard if paused.
- [ ] Keep all secrets out of the repository; confirm `git status` is clean of `.env`, keys and service account files.

## Acceptance criteria

- Production Supabase project has the complete schema, RLS/grants, RPCs, Edge Function, secrets and cron jobs, with no test data.
- The production APK is built with EAS, installs on a physical Android 8.0+ phone, and passes the production smoke test (auth, onboarding, tasks, completion, swap, both push types).
- `docs/SETUP_CUENTAS.md` or README notes reflect the final production IDs/config (without secrets) and operational steps.
- No development credentials are used in the production build.

## Notes

- Do not reuse the development project for real household data; keep dev for testing.
- If the OAuth app stays in Testing mode, remember that only listed test users can sign in — every household member must be added before rollout.
- Distribution stays APK-only; no Google Play submission (out of scope).
