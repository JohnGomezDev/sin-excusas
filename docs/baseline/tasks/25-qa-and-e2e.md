# 25 — QA: automated checks, manual E2E on devices and bug fixing

- **Phase:** 4 — Quality
- **Depends on:** 16–24 (all features and polish)
- **Spec:** §8.3, §2.3, §9
- **User action required:** partial (test users' Google accounts; physical devices; optionally help reproduce issues found)

## Goal

Verify that the complete app works on real devices against the specification before producing a production build. Run every automated check, execute the full manual E2E checklist with at least three accounts (admin + two members) on physical Android phones using development builds, fix all defects found, and record the evidence.

## Scope

### Automated checks

- [x] `npm run typecheck` passes with zero errors.
- [x] `npm run lint` passes (no errors; warnings addressed or justified).
- [x] `npm test` passes (all unit tests: dates, error mapping, helpers).
- [x] `test:db` (task 09) passes against a freshly reset/applied dev database; include the compliance fixture from task 10.
- [x] Regenerate and commit `src/types/database.ts` if the schema changed since task 10; confirm no typecheck drift.
- [x] Build a fresh development build (EAS) including branding/native changes from task 24 and install it on the test phones.

### Manual E2E checklist (execute on physical devices, log results)

Use at least **3 Google test accounts** (Admin A, Member B, Member C) and at least 2 devices (third account can be on a second device or switch on one). Create a fresh dev household or reset test data.

**Auth and onboarding**
- [x] Google sign-in succeeds for A, B, C; cancel returns without error; session persists after closing/reopening the app; sign-out clears data and returns to login.
- [x] A creates a household and becomes admin; B joins with the code (including lowercase/spaces); C tries an invalid code and sees the Spanish error; B cannot create or join a second household.
- [x] Remove a test user from `household_members` via SQL in dev: the app returns to onboarding on refresh/realtime without showing stale household data.

**Catalog and assignments (admin)**
- [x] A creates tasks (Aseo, Cena, Almuerzo), renames one, sees the change in calendar; deletes one with confirmation and verifies future pending occurrences are gone, pending swaps expired, history preserved.
- [x] A creates a recurring assignment (e.g., "Cena todos los miércoles" for B) and a one-off future assignment for themselves; calendar shows them across the generation window.
- [x] Duplicate attempts are rejected with the conflicting dates listed: same task/person/date via recurring vs recurring, recurring vs one-off, one-off vs one-off, and vs swapped/overridden occurrences.
- [x] Two different members can have the same task on the same date.
- [x] Editing a rule changes only future pending linked occurrences; completed and swapped/overridden ones stay unchanged. Deleting a rule removes only pending linked future occurrences.
- [x] Admin overrides from day detail: reassign an occurrence to another member (duplicate rejected with message) and delete another; overridden occurrences detach from their rule.

**Completion rules**
- [x] B completes a task today → status and timestamp update on all devices (Realtime); un-completing works for B and for admin A the same day; C cannot un-complete it.
- [x] Admin cannot complete on behalf of another member.
- [x] Completion before/after the business day is rejected: verify with a timezone-shifted test household and/or right after midnight Bogotá time; messages are clear Spanish.
- [x] Overdue tasks are read-only in Hoy/calendar and count as missed in history immediately after midnight.

**Calendar and views**
- [x] Week and month views show all members' tasks with correct states and "Intercambiada" badges; navigation is bounded to the generation window; day detail matches the grid and legend.
- [x] "Hoy" shows own pending/completed/overdue/upcoming sections correctly; day rollover while app is open updates the view on focus/refresh.
- [x] Layout works on a small phone screen and with enlarged system font.

**Swaps**
- [x] B proposes swapping a "Cena" with C (candidate list shows only eligible same-task occurrences); C receives the push and sees it in "Recibidas".
- [x] C accepts → both occurrences swap assignees and show "Intercambiada" on every device; recurring rule keeps generating future occurrences; history records the accepted request.
- [x] C rejects another proposal; B cancels one; all devices reflect the statuses.
- [x] Third member cannot see request details; push tap opens the correct request detail; tapping a reminder push opens Hoy.
- [x] **Concurrent invalidation:** B proposes a swap; before C accepts, B completes (or admin reassigns/deletes) one of the occurrences; C accepting then shows a clear message and the request ends `expirada` without changing anything.
- [x] Duplicate-producing swap is rejected or excluded from candidates; chained swap on a received occurrence works; pending requests expire after their dates pass.

**Members and settings**
- [x] A shares the invite code; regenerating it invalidates the old code immediately and the new code works for a new user.
- [x] Expelling a member with ordinary future tasks works after confirmation, removes their tasks/swaps, keeps history, and sends their device back to onboarding.
- [x] Expelling a member with an accepted swap reverts the occurrence to the counterparty; a conflict case blocks expulsion with task/date details and succeeds after resolving it.
- [x] A changes the reminder hour (e.g., to the next hour) and the change takes effect today without duplicate reminders; changing it after today's reminder was sent applies tomorrow.

**Notifications**
- [x] Permission prompt appears contextually after joining; granting registers a token; denying leaves the app fully usable and Ajustes shows the denied state with a working shortcut to system settings.
- [x] Daily summary arrives at the household reminder hour with pending task names, only once per day, and is skipped when the member has no pending tasks; test manually by setting the hour to the next hour and via direct function invocation.
- [x] Foreground, background and killed-app delivery all work; Android notification channels show Spanish names; bell/tray icon looks correct.
- [x] Swap pending/accepted/rejected/canceled pushes reach the right recipient; tapping navigates correctly from cold and warm start.
- [x] Signing out unregisters the device; a different user signing in on the same device receives only their own notifications.

**History and resilience**
- [x] History numbers match seeded expectations for week/month, details show completed/missed with correct assignees and swapped badges; all members can view everyone's compliance.
- [x] Offline/airplane mode: screens show clear error/offline states, actions are not silently lost, retry works when back online.
- [x] No crashes, no stuck spinners, no raw English/SQL error messages, no tokens/secrets in logs (check `adb logcat` or the dev console).

### Fix and report

- [x] Log every defect found (symptom, steps, expected vs actual, task/file owner) and fix it in the corresponding feature; add unit/DB regression tests where applicable.
- [x] Re-run the affected checklist items and all automated checks after fixes.
- [x] Write `docs/qa-report.md` (English is fine) summarizing devices/Android versions, accounts used, checklist results, bugs found/fixed, and any accepted limitation.
- [x] Confirm with the user that no blocking defect remains before moving to release.

## Acceptance criteria

- All automated checks pass; the manual E2E checklist is fully executed with no open critical/major defects (minor cosmetic issues documented and accepted by the user).
- The QA report exists and is committed.
- The tested development build corresponds to the current code (no untested changes after the last fix).

## Notes

- Do not test with Expo Go. Use the EAS development build installed on physical Android devices.
- If a fix changes native config or assets, rebuild the development client before re-testing.
