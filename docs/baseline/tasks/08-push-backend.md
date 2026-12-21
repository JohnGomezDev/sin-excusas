# 08 — Push notification backend: send-push Edge Function, cron and events

- **Phase:** 1 — Backend
- **Depends on:** 06, 07
- **Spec:** §6.6, §3.3, §3.4, §3.5
- **User action required:** no for coding; user may need to confirm the FCM V1 credentials are attached to the EAS project (done in task 02) and, later in task 22, test on a device

## Goal

Provide the server-side push pipeline: store device push tokens, send one daily reminder summary per member at the household's reminder hour (skipping members with nothing pending), send immediate swap notifications, keep everything idempotent and secure, and wire the integration points left in tasks 06 and 07.

## Scope

### Schema

- [ ] `push_tokens`: `id`, `user_id`, `expo_token` (unique), `platform` (`android`), `device_name` (nullable), `is_active` (bool default true), `created_at`, `updated_at`. One user may have several devices; a device token belongs to only one user at a time.
- [ ] `notification_log`: `id`, `household_id` (nullable), `user_id`, `type` (`daily_reminder`), `business_date` (`date`), `sent_at`, with **unique** `(user_id, type, business_date)` — guarantees at most one daily reminder per user per day even across retries, cron overlaps, or reminder-hour changes.
- [ ] RPCs for token management (simple, owner-scoped; direct table writes for own tokens are also acceptable if policies are airtight — prefer RPCs for the token hand-off between users):
  - `register_push_token(p_expo_token text, p_device_name text default null)` → upserts by `expo_token`, assigns it to the caller (replaces any previous owner), marks active.
  - `unregister_push_token(p_expo_token text)` → removes/deactivates the caller's token (used on sign-out).
- [ ] RLS: users can only see/modify their own tokens; `notification_log` is not readable by clients (service role only). Grants explicit, nothing to `anon`.

### Edge Function `supabase/functions/send-push/`

- [ ] Deno + TypeScript, using `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` injected by the platform. Never expose the service key to the app.
- [ ] Authentication: the function is not public. Validate the caller (e.g., a shared secret header stored with `supabase secrets set` for cron/pg_net calls, or verify the service-role JWT used by pg_net). Document the mechanism.
- [ ] **Mode `reminder`** (called hourly by cron):
  1. Determine the current local hour for each household (using `households.timezone`, `America/Bogota`); select households where `reminder_hour` equals that local hour.
  2. For each member of those households, compute today's business date in the household timezone and their **pending** occurrences for that date (only their own pending tasks count; completed ones are excluded).
  3. Skip the member entirely if there are no pending occurrences.
  4. Claim the send by inserting into `notification_log` (`type = 'daily_reminder'`, `business_date`, `user_id`). If a row already exists, skip (never send two summaries on the same day).
  5. Build a **single summary notification per member** in Spanish, e.g. title `Tus tareas de hoy`, body `Hoy te toca: Cena, Aseo, Almuerzo` (task names in a readable order; truncate gracefully if long). Data payload: `{ "type": "daily_reminder", "businessDate": "YYYY-MM-DD" }`.
  6. Send via Expo Push API (`https://exp.host/--/api/v2/push/send`, batches ≤ 100) to all active tokens of that user, with Android channel `reminders` (the app creates channels with matching ids).
  7. Process Expo receipts/tickets: deactivate tokens reported as `DeviceNotRegistered` / invalid.
  8. If sending fails for a transient reason, log the error; decide and document whether the log row is kept or rolled back per token/user (must not cause duplicates).
- [ ] **Mode `swap`** (called synchronously/asynchronously via `pg_net` from the swap/household RPCs): given the event and request id, load the request and determine the recipient(s):
  - `swap_requested` → target user.
  - `swap_accepted` / `swap_rejected` → requester.
  - `swap_canceled` → target.
  - `swap_expired` due to admin/expulsion action → affected party.
  - Title/body in Spanish with the task name and dates, e.g. `Nueva solicitud de intercambio`, `Ana quiere intercambiar la Cena del miércoles 24 por la del viernes 26`; data payload `{ "type": "swap", "swapRequestId": "..." }`; channel `swaps`.
- [ ] Internal SQL helper (e.g., `notify_swap_event(p_request_id uuid, p_event text)`) that posts to the Edge Function using `pg_net`. It must only be callable from other `security definer` RPCs (revoked from `authenticated`/`anon`) and must never make a business transaction fail if the HTTP call fails (async fire-and-forget).
- [ ] Wire the helper into: `propose_swap`, `respond_to_swap` (accept/reject/invalid), `cancel_swap`, `expel_member` (expired requests), and admin actions that expire requests where a notification is required by spec §6.6.2.

### Scheduling (`pg_cron` + `pg_net`)

- [ ] Enable extensions `pg_cron` and `pg_net` (if not already enabled by the platform; both available on the free plan).
- [ ] Cron job every hour on the hour (`0 * * * *`, UTC) invoking `send-push` in `reminder` mode with the shared secret, e.g. `net.http_post(url := '<project>.supabase.co/functions/v1/send-push', headers := jsonb_build_object('Content-Type','application/json','x-push-secret','<secret>'), body := '{"mode":"reminder"}'::jsonb)`.
- [ ] Cron job daily to extend the occurrence generation window (call `generate_occurrences_for_window` for all households) and run `expire_stale_swap_requests()`. Can be combined into one hourly job guarded by local hour/date.
- [ ] Deployment notes in the repo: `supabase functions deploy send-push`, `supabase secrets set ...`, how to invoke manually for testing.

## Acceptance criteria

- Invoking the Edge Function in reminder mode for the current hour sends exactly one Spanish summary per member with pending tasks, and none to members without pending tasks; a second invocation on the same day sends nothing (idempotent via `notification_log`).
- Changing a household's reminder hour applies as specified: if today's reminder has not been sent and the new hour is still ahead, it is sent today at the new hour; otherwise it applies the next day; never twice a day.
- Swap lifecycle events call the function and deliver the right notification to the right recipient; token deactivation works for invalid tokens.
- The function rejects unauthenticated callers without the secret; no secret is present in the repository or the app.
- Cron jobs appear in `cron.job` and run; generation window and swap expiration are maintained automatically.

## Notes

- Real end-to-end delivery on a phone is verified in task 22 (app registers tokens and handles channels/taps).
- Keep notification copy in Spanish; the string templates live in the Edge Function (server-side) and mirror the wording conventions of `src/i18n/es.ts`.
- Reminder timing accuracy is hourly cron plus delivery latency; a few minutes of delay is acceptable per spec §9.
- Cost: ~24 invocations/day (plus events) is negligible on the free tier (500,000 Edge Function invocations/month).
