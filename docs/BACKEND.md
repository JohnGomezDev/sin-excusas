# Backend (Supabase) — Sin Excusas

This document describes the Phase 1 backend: schema, RLS, RPCs, error conventions, push pipeline, deployment and tests. The product rules are defined in [`SPEC.md`](./SPEC.md).

## Tooling and workflow

The Supabase CLI is pinned as a dev dependency (`supabase` 3.x). Its project config lives in `supabase/config.jsonc` (the v3 CLI replaced `config.toml` with `config.jsonc`).

```bash
npx supabase login
npx supabase link --project-ref <dev-project-ref>
npm run db:push                 # applies supabase/migrations/*.sql remotely
npx supabase functions deploy send-push --no-verify-jwt
npm run test:db                 # pgTAP suite against the linked project
npm run db:types                # regenerates src/types/database.ts
```

- All schema changes go through versioned SQL in `supabase/migrations/`; never edit the remote schema from the dashboard.
- After any migration that changes the `public` schema, run `npm run db:types` and commit `src/types/database.ts`.
- The database tests are self-contained transactions: each file starts a transaction, creates its own users/household fixtures and rolls everything back at the end.

## Schema summary

All identifiers are English `snake_case`. Timestamps are `timestamptz`; business dates are `date` evaluated in the household timezone (`households.timezone`, default `America/Bogota`).

| Table | Purpose |
|---|---|
| `profiles` | One row per `auth.users` user (`full_name`, `email`, `avatar_url`), synced by the `auth.users` trigger. |
| `households` | Household name, unique 8-char `invite_code`, `timezone`, `reminder_hour` (0–23, default 12). |
| `household_members` | Membership with role `admin`/`member`; unique `user_id` (one household per user), partial unique index allows at most one admin per household. |
| `tasks` | Household chore catalog; name trimmed 1–50 chars, unique per household case-insensitively; `is_archived` marks deleted tasks. |
| `assignments` | Rules: `recurring` (`weekday` ISO 1–7 Monday=1 + `start_date`) or `one_off` (`occurrence_date`). Check constraint enforces fields per kind. |
| `occurrences` | Concrete task/assignee/date rows. Unique `(household_id, task_id, occurrence_date, assignee_id)` enforces the no-duplicate rule. `status` is `pending`/`completed`. |
| `assignment_exclusions` | Internal table recording `(assignment_id, occurrence_date)` dates detached from a rule (accepted swap, admin override, deleted individual occurrence) so the generator never recreates them. No client access. |
| `swap_requests` | Request between two members (`requested_by`, `target_user_id`) to swap two occurrences of the same task, with date snapshots and status `pending`/`accepted`/`rejected`/`canceled`/`expired`. Partial unique indexes + trigger enforce one pending request per occurrence. |
| `push_tokens` | Expo push tokens per user/device (`expo_token` unique, `platform = 'android'`, `is_active`). |
| `notification_log` | Service-role-only idempotency log; unique `(user_id, type, business_date)`. `type = 'daily_reminder'`. |

### Derived `overdue` state

`overdue` is never stored. It is computed as `status = 'pending' AND occurrence_date < business_date` (household timezone). SQL helper: `public.occurrence_state(status, occurrence_date, business_date)`. The app can also derive it from the business date in `America/Bogota`.

### Generation window

- `households` current calendar month + two following months in the household timezone.
- `generate_occurrences_for_window(household_id)` materializes recurring rules from `max(start_date, business_date)` to the end of the window, skipping `assignment_exclusions` and existing occurrences (`on conflict do nothing`). It is idempotent and runs inside assignment RPCs plus the daily cron job.
- One-off assignments insert their occurrence immediately when created via `create_one_off_assignment`; the generator also repairs them inside the window.
- Detached occurrences (`assignment_id IS NULL`) and excluded dates are never regenerated or touched by rule edits.

## Security model

- **RLS enabled on every table.** Reads are limited to the caller's household; `swap_requests` rows are readable only by `requested_by` or `target_user_id` (not even the household admin) and only while the reader is still a household member.
- **No direct client writes** on domain tables. Clients only have `SELECT` grants on `profiles`, non-sensitive `households` columns, `household_members`, `tasks`, `assignments`, `occurrences`, `swap_requests` and `push_tokens` (own rows). `assignment_exclusions` and `notification_log` have no client access.
- `households.invite_code` is excluded from column-level `SELECT`; clients read the household through `get_my_household()`, which returns `invite_code` only for admins.
- All mutations go through `security definer` RPCs with `set search_path = ''` and schema-qualified names. Internal helpers are revoked from `public`, `anon` and `authenticated`.
- `anon` has no table grants and no RPC execute grants.
- Helper functions used by RLS (`current_household_id`, `is_household_member`, `is_household_admin`, `shares_household_with`) are `security definer` to avoid recursive policy evaluation on `household_members`.
- Push tokens are kept on expulsion (tokens are per user/device, not per household); expelled users stop receiving household reminders because reminder queries only consider current `household_members`.

## RPC catalogue (client-callable, `authenticated`)

Error convention: stable English codes in the exception message (SQLSTATE `P0001`); optional JSON/CSV details in `DETAIL` (e.g. `CONFLICT_DATES` with comma-separated ISO dates). The app maps codes to Spanish copy.

### Onboarding / household
- `create_household(p_name text) → households` — rejects `NOT_AUTHENTICATED`, `INVALID_HOUSEHOLD_NAME`, `ALREADY_IN_HOUSEHOLD`.
- `join_household(p_invite_code text) → households` — trims/uppercases code; rejects `INVALID_INVITE_CODE`, `ALREADY_IN_HOUSEHOLD`; atomic via unique `user_id`.
- `regenerate_invite_code() → text` — admin only (`NOT_ADMIN`); old code stops working immediately.
- `get_my_household() → (id, name, invite_code, timezone, reminder_hour, created_by, created_at, updated_at, role)` — `invite_code` is `NULL` for members; returns no row for users without a household.
- `set_reminder_hour(p_hour smallint) → smallint` — admin only, `INVALID_REMINDER_HOUR` outside 0–23.

### Task catalog
- `create_task(p_name text) → tasks` — admin; `INVALID_TASK_NAME`, `TASK_NAME_EXISTS`.
- `rename_task(p_task_id uuid, p_name text) → tasks` — admin; `TASK_NOT_FOUND`, `TASK_ARCHIVED`, `TASK_NAME_EXISTS`; renames reflect in all occurrences/history via join.
- `delete_task(p_task_id uuid) → void` — admin; archives task, expires pending swaps on the task, deletes pending future occurrences (`date >= business date`) and all its assignment rules, preserves completed/overdue history. Errors: `TASK_NOT_FOUND`, `TASK_ALREADY_ARCHIVED`.

### Assignments and occurrences
- `create_recurring_assignment(p_task_id uuid, p_assignee_id uuid, p_weekday smallint, p_start_date date DEFAULT NULL) → assignments` — admin; default start date is household business date; validates membership/weekday/task; rejects conflicts (`CONFLICT_DATES` with every conflicting date in detail) and generates occurrences immediately.
- `create_one_off_assignment(p_task_id uuid, p_assignee_id uuid, p_occurrence_date date) → assignments` — admin; rejects past date (`DATE_IN_PAST`) and duplicates (`CONFLICT_DATES`).
- `update_assignment(p_assignment_id uuid, p_task_id uuid DEFAULT NULL, p_assignee_id uuid DEFAULT NULL, p_weekday smallint DEFAULT NULL, p_start_date date DEFAULT NULL, p_occurrence_date date DEFAULT NULL) → assignments` — admin; applies only to pending linked occurrences `date >= business date`; completed/detached occurrences untouched; conflicts rejected with `CONFLICT_DATES`; pending swaps on affected occurrences are expired (`ASSIGNMENT_UPDATED`). One-off past rule edits return `ASSIGNMENT_IN_PAST`.
- `delete_assignment(p_assignment_id uuid) → void` — admin; expires pending swaps (`ASSIGNMENT_DELETED`), removes pending future linked occurrences, preserves completed/overdue history (`assignment_id` becomes `NULL`).
- `reassign_occurrence(p_occurrence_id uuid, p_new_assignee_id uuid) → occurrences` — admin; pending future only (`OCCURRENCE_NOT_PENDING`, `DATE_IN_PAST`); rejects duplicates (`DUPLICATE_TASK`); expires pending swaps (`OCCURRENCE_REASSIGNED`); detaches occurrence (`assignment_id = NULL`) and records exclusion.
- `delete_occurrence(p_occurrence_id uuid) → void` — admin; pending future only; expires pending swaps (`OCCURRENCE_DELETED`); records exclusion so the rule never regenerates it.

### Completion
- `complete_occurrence(p_occurrence_id uuid) → occurrences` — only current assignee (`NOT_ASSIGNEE`), only on household business date (`NOT_TODAY`). Already completed is an **idempotent no-op** returning the existing row. Expires pending swaps on the occurrence (`OCCURRENCE_COMPLETED`, no push).
- `uncomplete_occurrence(p_occurrence_id uuid) → occurrences` — current assignee or household admin (`NOT_ALLOWED` otherwise), completed only (`NOT_COMPLETED`), same day only (`NOT_TODAY`); clears `completed_at`/`completed_by`.

### Swaps
- `list_swap_candidates(p_my_occurrence_id uuid, p_target_user_id uuid) → SETOF occurrences` — eligible target occurrences of the same task (pending, date >= business date, owned by target, no pending request, different date, no duplicate violation). Returns empty for invalid source/self/non-member targets.
- `propose_swap(p_my_occurrence_id uuid, p_target_occurrence_id uuid) → uuid` — validates all rules and creates a pending request. Codes: `OCCURRENCE_NOT_FOUND`, `NOT_ASSIGNEE`, `OCCURRENCE_NOT_PENDING`, `DATE_IN_PAST`, `SAME_USER`, `NOT_MEMBER`, `DIFFERENT_TASK`, `SAME_DATE`, `SWAP_IN_PROGRESS`, `DUPLICATE_TASK`.
- `respond_to_swap(p_request_id uuid, p_accept boolean) → swap_requests` — target only (`NOT_ALLOWED`), pending only (`REQUEST_NOT_PENDING`), `INVALID_INPUT` for null flag. On accept revalidates everything inside the transaction with row locks; if invalid, marks the request `expired` with reason and returns the expired row without modifying occurrences. On success swaps both assignees, sets `assignment_id = NULL`, `is_from_swap = true`, creates exclusions and returns `accepted`. Reject returns `rejected`.
- `cancel_swap(p_request_id uuid) → swap_requests` — requester only (`NOT_ALLOWED`), pending only (`REQUEST_NOT_PENDING`); returns `canceled` (or `expired` if revalidation fails when canceling).
- Internal helpers (revoked from clients, available to `service_role`/cron): `expire_stale_swap_requests()`, `swap_request_invalid_reason(request_id)`, `expire_swap_requests_for_occurrence/assignment/task(...)`.

Expiration reasons: `DATE_PASSED`, `OCCURRENCE_COMPLETED` (completion cascade), `OCCURRENCE_DELETED`, `OCCURRENCE_REASSIGNED`, `TASK_ARCHIVED`, `ASSIGNMENT_UPDATED`, `ASSIGNMENT_DELETED`, `MEMBER_EXPELLED`, `DUPLICATE_TASK`, `OCCURRENCE_CHANGED`, `OCCURRENCE_NOT_PENDING`, `OCCURRENCE_MISSING`, `MEMBER_NOT_IN_HOUSEHOLD`.

### Expulsion
- `expel_member(p_user_id uuid) → jsonb` — admin only (`NOT_ADMIN`), target in same household (`NOT_MEMBER`), not self (`CANNOT_EXPEL_SELF`). In one transaction:
  1. Validates all swap-derived pending future occurrences can revert to the counterparty of the most recent accepted swap; if the counterparty left or a duplicate would be created, aborts with `EXPULSION_CONFLICT` and detail like `Regar (2026-12-26), ...` before changing anything.
  2. Expires pending swaps involving the expelled member (`MEMBER_EXPELLED`) and sends `swap_expired` notifications.
  3. Deletes pending future occurrences linked to the member's rules and pending future detached occurrences without accepted-swap origin (admin overrides).
  4. Reverts pending future swap-derived occurrences to the counterparty (keeps `assignment_id = NULL` and `is_from_swap = true`).
  5. Deletes the member's assignment rules and membership; completed/overdue history is preserved.
  - Returns counts: `{"deleted_assignments", "deleted_occurrences", "reverted_occurrences", "expired_swap_requests"}`.
  - Push tokens are not deleted (per user/device); the expelled user no longer receives household reminders.

### Compliance / history
- `get_household_compliance(p_from date, p_to date) → TABLE(user_id, due_count, completed_count, missed_count, compliance_rate)` — any household member; counts occurrences with `occurrence_date BETWEEN p_from AND p_to AND occurrence_date <= business_date today`; includes current members with zero due; `missed = due - completed`; `compliance_rate = completed / due` (numeric 0 when due = 0). Rejects `INVALID_DATE_RANGE` (`p_from > p_to` or null) and `DATE_RANGE_TOO_LARGE` (more than 366 days).

### Push tokens
- `register_push_token(p_expo_token text, p_device_name text DEFAULT NULL) → push_tokens` — upserts by `expo_token`, replaces any previous owner, reactivates token; blank token → `INVALID_PUSH_TOKEN`.
- `unregister_push_token(p_expo_token text) → void` — deactivates the caller's token (used on sign-out).

## Push backend

### Edge Function `send-push`

`supabase/functions/send-push/index.ts` plus grouped types in `types/*.types.ts`, formatting/domain helpers in `utils/*.utils.ts` and `constants.ts` (Deno/TypeScript). Uses `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` injected by the platform; no service key exists in the app or repo.

Authentication: required header `x-push-secret` matching the Edge Function secret `PUSH_CRON_SECRET`. Deploy with JWT verification disabled so the shared secret is the gate:

```bash
npx supabase functions deploy send-push --no-verify-jwt
```

Modes:

- `{"mode":"reminder"}` (hourly cron): finds households whose local hour equals `reminder_hour`; computes each member's household-local business date and pending occurrences for that date; skips members with no pending tasks or no active tokens; claims at most one reminder per `(user_id, 'daily_reminder', business_date)` via `notification_log` unique constraint; sends one Spanish summary (`Tus tareas de hoy` / `Hoy te toca: ...`) to all active tokens with `channelId: "reminders"` and data `{type:"daily_reminder", businessDate}`; deactivates tokens reported as `DeviceNotRegistered`, `InvalidToken` or `MismatchedSenderId`.
  - **At-most-once decision:** the `notification_log` row is kept even if Expo delivery fails transiently; failures are logged and the member misses that day's reminder rather than risking two reminders on the same day. A second invocation/reminder-hour change can never send twice.
- `{"mode":"swap","event":"swap_requested|swap_accepted|swap_rejected|swap_canceled|swap_expired","swapRequestId":"<uuid>"}`: loads the request, resolves recipients among current household members (`swap_requested` → target; accepted/rejected → requester; canceled → target; expired → both parties still in the household, which excludes an expelled member), and sends Spanish copy with task name and dates, data `{type:"swap", swapRequestId}`, `channelId: "swaps"`.

### Database → Edge notifications

- SQL helper `notify_swap_event(request_id, event)` posts asynchronously through `pg_net`; wrapped so a missing vault secret or failed HTTP call never aborts a business transaction.
- Wiring: `propose_swap` (`swap_requested`), `respond_to_swap` (`swap_accepted`/`swap_rejected`/`swap_expired`), `cancel_swap` (`swap_canceled`/`swap_expired`), admin expiration cascades (`swap_expired`), `expel_member` (`swap_expired`). `complete_occurrence` expiry is silent per spec §6.6.2.
- Function URL and shared secret are read from Supabase Vault (never committed):
  - `send_push_url` = `https://<project-ref>.supabase.co`
  - `send_push_secret` = same value as the Edge Function secret `PUSH_CRON_SECRET`

One-time setup (run values locally, never paste secrets into Git/chat):

```bash
# Generate a random secret locally, set it on the Edge Function:
openssl rand -hex 32
npx supabase secrets set PUSH_CRON_SECRET=<generated-secret>

# Store the URL and the same secret in Vault (SQL editor / psql as postgres):
# select vault.create_secret('https://<project-ref>.supabase.co', 'send_push_url');
# select vault.create_secret('<generated-secret>', 'send_push_secret');
```

### Cron jobs (`pg_cron`, UTC)

Migration 08 enables `pg_cron` + `pg_net` and schedules:

- `send-push-reminder-hourly`: `0 * * * *` → `select public.run_hourly_reminder();`
- `daily-maintenance`: `0 5 * * *` (00:00 Bogotá) → `select public.run_daily_maintenance();` which runs `generate_occurrences_for_window` for every household and `expire_stale_swap_requests()`.

Manual invocation for testing:

```bash
curl -X POST "https://<project-ref>.supabase.co/functions/v1/send-push" \
  -H "Content-Type: application/json" \
  -H "x-push-secret: <secret>" \
  -d '{"mode":"reminder"}'
```

## Database tests (`supabase/tests/database/`)

- Run with `npm run test:db` (`supabase test db --remote --yes` against the linked project). The CLI runs `pg_prove` via Docker; if Docker is unavailable, run the same `.sql` files with `psql`/`pg_prove` against the project connection. Requires the `pgtap` extension (`create extension if not exists pgtap with schema extensions;`).
- Shared helpers in `_helpers.psql` (included with `\ir`, not a `.sql` test file): create auth users (trigger creates profiles), set JWT claims (`tests.act_as`), capture structured errors (`tests.error_details`).
- Test files cover constraints, RLS/grants, onboarding/catalog, assignments/occurrences/conflicts, completion and household-timezone midnight boundaries, swaps/revalidation/cascades/date expiry, expulsion/reversion/conflict, reminder hour, and compliance. All fixtures roll back.

### Verification queries reused from task 03

The onboarding and RLS verification snippets live as executable assertions in `03_onboarding_and_catalog.sql` and `02_rls_and_grants.sql`: create household → second create rejected → join valid code → join invalid code rejected → join while already in household rejected → admin regenerates code → old code invalid → member/admin visibility of `invite_code` → cross-household RLS isolation.

## Notes / decisions

- **Supabase config format:** current CLI v3 writes `supabase/config.jsonc`; the legacy `config.toml` is not used.
- **No hardcoded project ref or secrets in migrations.** Vault lookup is dynamic; if the two Vault secrets are absent, `notify_swap_event` / `run_hourly_reminder` silently no-op so migrations and tests work before push credentials are configured.
- **Detached occurrences in conflict detection:** `find_conflicting_dates` treats detached occurrences (`assignment_id = NULL`) as conflicts; migration `20261221130000_fix_conflict_detection_detached_occurrences.sql` fixes the NULL predicate bug found by the test suite.
- **Date expiry tests** switch household timezone from `Etc/GMT+12` to `Pacific/Kiritimati` (26 hours apart) so the local business date always advances regardless of the time of day.
