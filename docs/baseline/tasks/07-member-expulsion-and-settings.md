# 07 — Member expulsion and household settings RPCs

- **Phase:** 1 — Backend
- **Depends on:** 03, 04, 05, 06
- **Spec:** §6.1.5, §6.1.6, §6.6.1, §6.3.7, §7.2
- **User action required:** no

## Goal

Implement the admin-only operations for household administration: expelling a member with all its data consequences, and (if not already done in task 03) setting the household reminder hour. Ensure an expelled member loses access immediately and no orphaned assignments remain.

## Scope

### Expulsion — `expel_member(p_user_id uuid)`

- [ ] Admin only (`NOT_ADMIN`), target must belong to the admin's household (`NOT_MEMBER`), admin cannot expel themselves (`CANNOT_EXPEL_SELF`). Household cannot be deleted or left by the admin in v1.
- [ ] Runs in one transaction and performs:
  1. Expire/cancel all **pending** swap requests involving the expelled user (as requester or target); mark them `expired` with reason `MEMBER_EXPELLED` (notify affected parties in task 08 where applicable).
  2. Delete the member's assignment **rules** (recurring and one-off) and their pending future occurrences (date ≥ business date) derived from those rules.
  3. For pending future occurrences the member owns **because of accepted swaps**: revert each to the counterparty of the most recent accepted swap that affected it. If the counterparty is no longer a member of the household, or reverting would violate the no-duplicate rule (the counterparty already has that task on that date; check the unique constraint), **abort the whole expulsion** with a clear error that identifies the task name and date(s) to resolve first (`EXPULSION_CONFLICT`).
  4. Pending future occurrences assigned to the member through an **admin override** (detached, no accepted-swap origin) are deleted, like their other future tasks.
  5. Completed occurrences (history) are preserved untouched.
  6. Delete the `household_members` row, ending access. Delete/deactivate the user's push tokens related to this household? Push tokens are per user/device, not per household; keep them but the user will no longer receive household reminders because they are no longer a member. Document the chosen behavior.
- [ ] Returns a structured summary (e.g., counts of removed occurrences, expired swaps) useful for the admin confirmation feedback.
- [ ] Because an expelled user has no household, they can create a new household or join another with a code (verify no leftover state blocks this).

### Household settings

- [ ] `set_reminder_hour(p_hour smallint)` (admin only, integer 0–23; minutes fixed at `:00`): ensure it exists by the end of this task (implement here if task 03 left it out). Default for new households is `12` (noon), and `households.reminder_hour` has a check constraint. Changing it must never cause two daily reminders on the same day (task 08 handles this with `notification_log`).
- [ ] Confirm RLS on `household_members` / `households` prevents non-admin direct writes and that the expelled user's next request cannot read any household data (helper functions rely on membership).

### Tests / verification snippets

- [ ] Expel a member with only rule-derived future tasks → rules and occurrences removed, history kept, membership gone.
- [ ] Expel a member who owns an occurrence via an accepted swap → occurrence reverts to the counterparty.
- [ ] Expel a member when reverting would create a duplicate → blocked with task/date details; after the admin resolves it (e.g., deletes/reassigns the conflicting occurrence), expulsion succeeds.
- [ ] Expel with pending swap requests → requests expired.
- [ ] Admin cannot expel self; non-admin cannot expel; expelling a user from another household fails.
- [ ] Expelled user loses SELECT access to all household tables and cannot call household RPCs.

## Acceptance criteria

- All rules above hold, verified with SQL tests that will be consolidated in task 09.
- RPCs and helper functions have explicit grants; no client can write `household_members` directly.
- Reminder hour can be changed only by the admin and accepts values 0–23.

## Notes

- The accepted-swap chain matters: "counterparty of the most recent accepted swap that affected the occurrence" = the other user in that swap. For an occurrence that swapped A→B and later B→C, if C is expelled, it reverts to B (the most recent counterparty), subject to the duplicate check.
- Profile rows remain; expulsion only removes membership. Account deletion is out of scope (spec §10).
