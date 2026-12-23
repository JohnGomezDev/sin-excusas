# 09 — Backend test suite: RLS, constraints and RPC edge cases

- **Phase:** 1 — Backend
- **Depends on:** 03–08
- **Spec:** §7.2, §8.3, §6 (all rules)
- **User action required:** no (runs against the development Supabase project or local Supabase stack)

## Goal

Prove that the database enforces every business and security rule without relying on the app. Build an automated SQL test suite (pgTAP via `supabase test db`, or equivalent SQL assertion scripts run against the dev project) covering constraints, RLS isolation and RPC behavior, including the edge cases listed in spec §8.3.

## Scope

- [x] Set up the test location (e.g., `supabase/tests/database/*.sql` with pgTAP helpers) and an npm script such as `test:db` that runs it against the dev database/project. Document prerequisites (e.g., `create extension if not exists pgtap` and the DB connection/`--db-url`).
- [x] Tests create their own users/households in a transaction (or clean up afterwards) and never touch real pilot data.
- [x] For time-dependent rules, use the household timezone field to shift the business date when needed (e.g., temporarily set a household timezone to UTC+14/UTC−12 so its local date differs from Bogotá) instead of mocking `now()`. Restore values inside the test transaction.

### Constraint tests

- [x] One household per user; at most one admin per household; invalid role rejected.
- [x] Invite code unique (and regeneration invalidates the old code).
- [x] Task name unique per household case-insensitively; 1–50 char limit.
- [x] `(household_id, task_id, occurrence_date, assignee_id)` uniqueness on occurrences; the same task on the same date for two different members is allowed.
- [x] At most one pending swap request per occurrence; valid status values only.
- [x] `notification_log` unique per `(user_id, type, business_date)`; `reminder_hour` check 0–23.

### RLS and grants tests

- [x] `anon` cannot read or execute anything (no table grants, no RPC execution).
- [x] A member only sees rows of their own household (profiles of household members, households, members, tasks, assignments, occurrences, history data).
- [x] Members of another household cannot call RPCs targeting foreign ids (households, tasks, occurrences, swap requests) and get a safe error.
- [x] Direct table writes by `authenticated` are denied for all domain tables (mutations only via RPCs); direct writes allowed only where explicitly designed (e.g., own push token through its RPC/policy).
- [x] Swap request rows are visible only to `requested_by` and `target_user_id` (not to other members, not even the admin).
- [x] Push tokens and `notification_log` are not readable across users; the Edge Function uses the service role.

### RPC behavior tests

- [x] **Onboarding:** create household, double create rejected, join valid code, join invalid code, join while already in a household rejected, regenerate code admin-only, old code invalid after regeneration.
- [x] **Catalog/assignments:** recurring generation covers current month + 2 months and is idempotent; one-off creates a single occurrence; past one-off date rejected; duplicate across recurring/recurring, recurring/one-off, one-off/one-off and detached occurrences rejected with conflicting dates listed; editing a rule updates only pending linked occurrences from today on; completed and detached occurrences untouched; rule sync after create/edit is immediate; task rename reflected; task archive/delete removes future pending occurrences and keeps completed history; admin overrides detach and are not affected by later rule edits.
- [x] **Completion:** assignee completes on the business day; rejected before/after the day (use timezone shift to simulate day changes); non-assignee rejected; admin cannot complete for others; admin and assignee can un-complete on the same day; un-complete locked after the day; wrong-user un-complete rejected; fields cleared on un-complete.
- [x] **Swaps:** valid proposal; candidate list excludes ineligible occurrences (completed, other task, same date, duplicates, pending request, self); all proposal rejection codes; accept swaps assignees atomically and detaches both occurrences from rules; reject and cancel permissions; revalidation failure on accept marks the request expired and changes nothing; duplicate-creating swap rejected; chained swaps allowed; already-swapped occurrence still respects future rule edits; completion/deletion/reassignment/rule edits expire related pending requests; date passing expires requests (timezone shift).
- [x] **Expulsion:** rule-derived tasks removed; occurrences from accepted swaps revert to the counterparty; conflict blocks expulsion with task/date info and succeeds after resolution; admin-override occurrences removed; pending swaps expired; history preserved; expelled user has no access and can create/join a household again; cannot expel self or by non-admin.
- [x] **Reminder hour:** admin-only change, range check, default 12 for new households.
- [x] **Compliance/history (task 10):** numbers match a known fixture (completed / due up to today within period).
- [x] Optional but recommended concurrency checks: two sessions accepting the same/dependent swaps, or completing while accepting — at least document manual verification; use row locks and unique constraints as the guarantee.

## Acceptance criteria

- The full suite passes with a single command on a clean dev database after applying migrations.
- Every rule in spec §6.1–§6.6 that lives in the database has at least one positive and one negative test.
- Any bug found in earlier tasks is fixed in the owning task's migration (new migration file preferred over editing old ones once applied remotely) and noted in the final report.

## Notes

- Keep test names in English, descriptive (`it('rejects completing an occurrence on a previous business day')` style or pgTAP equivalents).
- These tests are the main regression safety net for future changes; keep them deterministic and independent from the real household data.
