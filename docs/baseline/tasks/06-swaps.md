# 06 — Swaps (barter) backend

- **Phase:** 1 — Backend
- **Depends on:** 04, 05
- **Spec:** §6.5, §7.2, §6.3.7, §6.4.2, §6.6.2
- **User action required:** no

## Goal

Implement the full swap (barter) domain in Postgres: two members exchange two concrete occurrences of the **same task**, each keeping the other date; acceptance is atomic and revalidates every rule; pending requests expire automatically when they stop being valid. Also wire swap auto-expiration into the existing RPCs from tasks 04 and 05.

## Scope

### Schema

- [x] `swap_requests`: `id`, `household_id`, `task_id`, `requested_by` (requester user id), `target_user_id`, `requester_occurrence_id`, `target_occurrence_id`, `requester_date` (`date`, snapshot), `target_date` (`date`, snapshot), `status` (`pending` | `accepted` | `rejected` | `canceled` | `expired`), `created_at`, `responded_at`, `resolved_by`, `expired_reason` (text, nullable). Indexes on household, status, requester, target.
- [x] DB guarantees: at most one **pending** request per occurrence (as requester or target occurrence) via partial unique indexes or equivalent; accepted swaps can be chained later (an already swapped occurrence may participate in a new request if it is still pending, future and has no other pending request).
- [x] RLS: a swap request row is selectable **only** by `requested_by` or `target_user_id`; household admins do **not** see request details. No direct client writes; all mutations via RPCs.

### RPCs

- [x] `list_swap_candidates(p_my_occurrence_id uuid, p_target_user_id uuid)` (or a view/RPC with equivalent behavior): returns the target member's eligible occurrences of the **same task**: pending, date today or later, owned by the target, no pending swap request, target ≠ caller, date ≠ my date, and no duplicate violation (caller does not already have that task on the target date; target does not already have the task on my date). Keeping this filter server-side lets the app show only valid candidates.
- [x] `propose_swap(p_my_occurrence_id uuid, p_target_occurrence_id uuid)` → validates caller owns the first occurrence, the target occurrence belongs to another member of the same household, same task, distinct dates, both pending with date ≥ business date (today allowed), neither has a pending request, no duplicate violation after swapping. Returns the created request id. Stores `task_id`, user ids and date snapshots.
- [x] `respond_to_swap(p_request_id uuid, p_accept boolean)`:
  - Only the `target_user_id` while `status = 'pending'` (`NOT_ALLOWED` otherwise).
  - If accepting: **revalidate all proposal conditions against current state** inside the transaction with row locks on both occurrences. On failure: mark the request `expired` with a reason, commit that state, and return/raise an informative result so the app can tell the recipient it is no longer valid. On success: update both occurrences (`assignee_id` exchanged, `assignment_id = null` for both, `is_from_swap = true` for both, `updated_at`), set `status = 'accepted'`, `responded_at`, `resolved_by`. The partial unique constraint on `(household_id, task_id, occurrence_date, assignee_id)` is the last line of defense.
  - If rejecting: set `status = 'rejected'`, `responded_at`, `resolved_by`.
  - Emit swap notification events through the push backend (task 08): accepted/rejected → notify requester.
- [x] `cancel_swap(p_request_id uuid)`: only `requested_by` while pending → `canceled`; notify target (task 08).
- [x] Expiration helper `expire_stale_swap_requests()`: marks pending requests `expired` when `requester_date < business date` or `target_date < business date` (i.e. once a date is in the past) or when any involved occurrence is no longer pending/valid. Invoked lazily at the start of swap RPCs, by cron, and by the cascades below.
- [x] **Cascades into earlier RPCs** (update the functions created in tasks 04 and 05): expire pending swap requests when an involved occurrence is completed (`complete_occurrence`), deleted (`delete_task`, `delete_occurrence`, `delete_assignment`, `update_assignment`), or reassigned (`reassign_occurrence`, assignment edits). Prefer one shared SQL helper called by each RPC over duplicating logic; verify no trigger races with the acceptance transaction.
- [x] Notification hooks: the RPCs call the notification helper from task 08 (to be added when task 08 is implemented; leave a clearly marked integration point and complete it in task 08, whose acceptance criteria include swap events).
- [x] Grants: `execute` on client-facing RPCs to `authenticated`; internal helpers revoked; nothing to `anon`.

## Acceptance criteria

- A valid proposal creates a `pending` request; the target can accept it and both occurrences exchange assignees with `assignment_id = null`; the original recurring rule continues generating future occurrences unchanged.
- The requester can cancel; the target can reject; no third user can read or respond to the request (RLS + RPC checks).
- Proposal is rejected when: same user, different task, same date, past date, occurrence already completed, occurrence has another pending request, or the swap would create a duplicate task/person/day.
- A request whose state changed between proposal and acceptance (date passed, occurrence completed/reassigned/deleted, duplicate created) becomes `expired` on acceptance and no occurrences are modified.
- Chained swaps work (an occurrence received via an accepted swap can be proposed again if still pending/valid) and the full history of accepted swaps is preserved in `swap_requests`.
- `expire_stale_swap_requests()` expires requests whose dates passed; completes/deletes/reassigns expire related pending requests.

## Notes

- Only the two dates change; rules are never edited by a swap.
- Whoever accepts must be the current target user; after an accepted swap the new assignee keeps the normal rights (complete on the day, propose new swaps).
- Dates stored as `date`, evaluated in the household timezone.
- Error codes (English, stable): e.g. `SAME_USER`, `DIFFERENT_TASK`, `SAME_DATE`, `DATE_IN_PAST`, `NOT_ASSIGNEE`, `NOT_PENDING`, `OCCURRENCE_NOT_PENDING`, `SWAP_IN_PROGRESS`, `DUPLICATE_TASK`, `REQUEST_NOT_PENDING`, `NOT_ALLOWED`, `REQUEST_INVALID`.
