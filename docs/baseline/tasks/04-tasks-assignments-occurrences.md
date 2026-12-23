# 04 — Task catalog, assignments and occurrences

- **Phase:** 1 — Backend
- **Depends on:** 03
- **Spec:** §6.2, §6.3, §6.7, §7.2, §5
- **User action required:** no

## Goal

Implement the core scheduling model: household task catalog, recurring (weekly) and one-off assignment rules, materialized occurrences within a rolling generation window, admin RPCs with conflict detection, the "no duplicate task/person/day" rule, and RLS.

## Scope

### Schema

- [x] `tasks`: `id`, `household_id`, `name` (trimmed, 1–50 chars, unique per household case-insensitively), `is_archived` (bool default false), `created_at`, `updated_at`.
- [x] `assignments`: `id`, `household_id`, `task_id`, `assignee_id` (member user id), `kind` (`recurring` | `one_off`), `weekday` (smallint 1–7, ISO Monday=1, required for recurring), `start_date` (`date`, required for recurring, default business date), `occurrence_date` (`date`, required for one-off), `created_at`, `updated_at`, plus a check constraint enforcing fields per `kind`.
- [x] `occurrences`: `id`, `household_id`, `task_id`, `assignee_id`, `occurrence_date` (`date`), `assignment_id` (nullable: null = detached from any rule), `is_from_swap` (bool default false; set to true by accepted swaps, stays true across later swaps/overrides so the calendar can show the "intercambiada" marker without exposing private swap details), `status` (`pending` | `completed`), `completed_at` (`timestamptz` null), `completed_by` (uuid null), `created_at`, `updated_at`.
  - **Unique constraint** on `(household_id, task_id, occurrence_date, assignee_id)` — the no-duplicate rule, enforced for active occurrences.
  - This unique constraint also applies across sources (rule, one-off, accepted swap, admin override), so all mutations below must maintain it.
- [x] Optionally keep a snapshot of task name? Not needed: task rename updates history per spec §6.2.2; archived tasks remain in the table so completed history keeps working.

### Generation

- [x] Function `generate_occurrences_for_window(p_household_id uuid)` (or per-household on-demand + cron) that materializes occurrences for the **current calendar month and the next two months** in the household timezone (`America/Bogota`), from active assignment rules, skipping dates where an occurrence for the same `(task, date, assignee)` already exists (idempotent). Trusted/server-side execution.
- [x] Occurrences generated from rules have `assignment_id` set to the rule; occurrences for one-off assignments are created with the assignment.
- [x] Detached occurrences (`assignment_id = null`, produced by accepted swaps or admin overrides) are never regenerated or modified by rule edits.
- [x] Schedule the daily window extension (cron/pg_cron) — may be wired together with the reminder cron in task 08, but the function must exist and be idempotent here.
- [x] Rule changes apply to **pending occurrences with date ≥ business date (today in Bogotá)** still linked to the rule (`assignment_id`), and never to completed or detached occurrences. Past pending occurrences (overdue) are not modified.

### RPCs (admin only unless noted; validate role, same household, conflict rules)

- [x] `create_task(p_name text)` / `rename_task(p_task_id uuid, p_name text)` / `delete_task(p_task_id uuid)`:
  - Delete = archive task; remove its assignment rules; delete its pending future occurrences (date ≥ today); completed occurrences are preserved.
  - Pending swap requests are not touched in this task because `swap_requests` does not exist yet; task 06 must add the auto-expiration cascade to `delete_task` (and to every RPC that deletes, reassigns or edits occurrences).
- [x] `create_recurring_assignment(p_task_id uuid, p_assignee_id uuid, p_weekday smallint, p_start_date date default null)` → validates membership and conflicts, creates rule, generates occurrences from max(start_date, today) through the window. Admin may assign to themselves.
- [x] `create_one_off_assignment(p_task_id uuid, p_assignee_id uuid, p_occurrence_date date)` → validates date is today or future, membership, duplicates; creates rule + occurrence.
- [x] `update_assignment(...)` / `delete_assignment(p_assignment_id uuid)`:
  - Edits/deletes apply to pending, non-detached occurrences with date ≥ today (delete removes those occurrences; edit updates assignee/date/weekday/task as applicable and regenerates them).
  - If the edit conflicts with detached or other occurrences → reject and return the conflicting dates (structured error message, e.g. `CONFLICT_DATES:<iso dates>` or a JSON detail).
  - Pending swap requests on affected occurrences are expired by the cascade added in task 06.
- [x] `reassign_occurrence(p_occurrence_id uuid, p_new_assignee_id uuid)` and `delete_occurrence(p_occurrence_id uuid)` (admin individual overrides):
  - Only pending occurrences with date ≥ today.
  - Reassignment must respect the unique rule; on success set `assignment_id = null` (detached) and `assignee_id = new`.
  - Delete removes the occurrence.
  - Expire/cancel pending swap requests for that occurrence (task 06 integration).
- [x] Conflict detection helper returns the list of conflicting dates (`date` values) so the app can show them; tests must cover recurring→recurring, recurring→one-off, one-off→one-off and detached-occurrence conflicts.
- [x] Schedule regeneration after rule creation/edit **inside the RPC transaction** (not relying only on the daily cron) so the calendar reflects changes immediately.

### RLS and grants

- [x] RLS enabled on `tasks`, `assignments`, `occurrences`.
- [x] Members can `select` rows of their own household (tasks, assignments, occurrences). No direct client writes: all mutations through RPCs.
- [x] Explicit grants: `select` to `authenticated`; `execute` on the RPCs to `authenticated`; internal/helper functions not executable by clients; nothing to `anon`.
- [x] Indexes: `occurrences(household_id, occurrence_date)`, `occurrences(assignee_id, occurrence_date)`, `occurrences(assignment_id)`, `assignments(household_id)`, `tasks(household_id)`.

## Acceptance criteria

- Creating a recurring assignment ("Aseo every Monday" starting today) generates occurrences on every Monday within the window; a one-off assignment creates exactly its date.
- Assigning the same task to two different members on the same date succeeds; assigning the same task to the same member twice on the same date is rejected by both validation and the DB constraint.
- Editing a recurring rule's assignee updates future linked occurrences but leaves completed and detached ones untouched; conflicts are rejected with the conflicting dates listed.
- Deleting an archived task removes future pending occurrences and preserves completed history.
- `reassign_occurrence` detaches the occurrence from its rule and subsequent rule edits no longer affect it.
- RLS tests confirm members of another household see nothing and cannot execute admin RPCs successfully.

## Notes

- "Today" must always be computed as the business date in the household timezone, never UTC date (`(now() at time zone 'America/Bogota')::date`).
- ISO weekday convention: 1 = Monday … 7 = Sunday (matches `date-fns` `getISODay` / Postgres `EXTRACT(ISODOW)`).
- Keep generation logic in one SQL function so RPCs and cron share the same behavior.
