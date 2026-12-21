# 05 — Occurrence completion rules

- **Phase:** 1 — Backend
- **Depends on:** 04
- **Spec:** §6.4, §6.7, §7.2
- **User action required:** no

## Goal

Implement the server-side rules that let the current assignee mark an occurrence as completed (or un-mark it) only during the occurrence's business day in `America/Bogota`, and let the admin un-mark completed occurrences on the same day.

## Scope

- [ ] RPC `complete_occurrence(p_occurrence_id uuid)`:
  - Caller must be the **current assignee** of the occurrence (`NOT_ASSIGNEE` otherwise).
  - Occurrence must be `pending` (`ALREADY_COMPLETED` if already completed — idempotent-friendly error or no-op, decide and document).
  - `occurrence_date` must equal the current business date in the household timezone: `(now() at time zone household.timezone)::date` (`NOT_TODAY` otherwise; covers both "too early" and "too late/overdue").
  - Sets `status = 'completed'`, `completed_at = now()`, `completed_by = auth.uid()`, updates `updated_at`.
  - Locks the occurrence row (`for update`) so concurrent requests/swap acceptance cannot race.
  - Expire pending swap requests that involve this occurrence (cascade added in task 06).
- [ ] RPC `uncomplete_occurrence(p_occurrence_id uuid)`:
  - Allowed for the current assignee **or** an admin of the household (same-day only).
  - Occurrence must be `completed` and `occurrence_date` must equal the current business date; after the day ends the state is locked (`NOT_TODAY` / `ALREADY_LOCKED`).
  - Sets `status = 'pending'`, clears `completed_at` and `completed_by`.
  - Never allow a member (non-admin) to un-mark another member's occurrence.
- [ ] Stable English error codes/messages for all failure cases, mapped to Spanish copy in the app (`src/i18n/es.ts`).
- [ ] Do **not** grant direct `insert/update/delete` on `occurrences` to `authenticated`; all writes go through RPCs. Grant `execute` on the two RPCs to `authenticated`.
- [ ] Overdue is a **derived** state: pending and `occurrence_date < business date`. Document a reusable read expression/view (e.g. `occurrence_state`  or client-side derivation using the business date) so the app never stores "overdue". No DB column for overdue.
- [ ] SQL verification queries/snippets for task 09: complete on the exact day works; before/after the day fails; wrong user fails; admin cannot complete for someone else; admin can un-mark on the same day; un-mark after the day fails; un-mark by another member fails; un-completing clears fields.

## Acceptance criteria

- A member can complete and un-complete their own occurrence on its business day; the stored `completed_at`/`completed_by` are correct.
- The same calls on the previous or next day are rejected with the right error codes, including the midnight boundary case in Bogotá (e.g. 23:59 vs. 00:01 Bogotá time even when UTC date is already the next day).
- An admin can un-mark any member's completed occurrence only on that same business day; an admin cannot mark it completed on behalf of the member.
- RLS prevents direct table updates from the client.

## Notes

- Use the household's stored timezone (`households.timezone`), currently `America/Bogota`; do not hardcode date arithmetic on the server's UTC timezone.
- Completion/un-completion must be atomic; an occurrence cannot be completed while a swap acceptance is in flight (row lock).
- Historical compliance numbers are computed in task 10 from these fields.
