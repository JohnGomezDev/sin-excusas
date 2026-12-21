# 27 — Household pilot, feedback fixes and final acceptance

- **Phase:** 4 — Quality
- **Depends on:** 26
- **Spec:** §2.3, §8.3, §9
- **User action required:** yes (admin invites the real household, everyone installs the APK and uses the app during the pilot, user reports issues and gives final sign-off)

## Goal

Put the production APK in the hands of the real household, support onboarding, fix any issues found in real usage, and verify the final acceptance criteria: a simple, fully functional, error-free app that satisfies the spec.

## Scope

### Rollout

- [ ] Prepare a short Spanish onboarding guide for the household: install the APK (allow unknown sources), sign in with the Google account added as test user (if the OAuth app is in Testing), join the household with the admin's invite code, accept notifications when asked.
- [ ] Confirm all household members' Google emails are allowed by the OAuth consent screen configuration (test users or published app).
- [ ] Admin sets up the real catalog, recurring/one-off assignments, reminder hour, and shares the invite code with the members.
- [ ] Verify on at least two real household devices: login, joining, reminder push at the chosen hour, swap notifications and completion updates.
- [ ] Monitor the production Supabase logs (Edge Function invocations, errors) and the pilot WhatsApp/chat for issues during the first days.

### Pilot operation and fixes

- [ ] Support the household through at least one full monthly cycle of use (assignments, swaps between members, completions, missed tasks, reminder delivery, admin edits/expulsions if needed).
- [ ] Collect issues/feedback, classify them (bug vs. wording/UX vs. new request out of scope), and fix bugs in the owning feature with regression tests where applicable. Anything from spec §10 is out of scope and should be noted for a future version, not implemented.
- [ ] If a fix needs a new build, increment `versionCode` (and patch version if appropriate), run the task 25 checks relevant to the change, build a new production APK via EAS, and send it to the household with brief release notes.
- [ ] If a business-rule interpretation needs to change, discuss it with the user first and update `docs/SPEC.md` accordingly before coding.

### Final acceptance

- [ ] Walk through the acceptance checklist with the user and confirm:
  - Google-only login works for every member; admin can also be assigned tasks, request swaps and receive requests.
  - Weekly recurring and one-off assignments, duplicate rule, calendar week/month views with everyone's status.
  - Completion only on the assigned day; un-completing that day; history/compliance visible to all.
  - Swap barter works end to end including rejection, cancellation, expiration and invalidation cases.
  - One daily reminder summary at the admin-chosen hour (omitted when nothing is pending) plus immediate swap notifications, with correct navigation on tap.
  - Invite code sharing/regeneration, expulsion rules, reminder-hour setting.
  - APK works on Android 8.0+ devices used by the household.
- [ ] Summarize the final state for the user: delivered features, known limitations, how to operate/maintain the app (builds, backups, Supabase pause/reactivation, adding members), and the recommended next steps (out-of-scope ideas for a future version).
- [ ] Mark all tasks done in `docs/baseline/tasks.md` once the user signs off.

## Acceptance criteria

- The household has used the production app for at least one monthly cycle with no open critical or major defects.
- All support fixes are deployed to production (new APK version installed if there were app changes).
- The user signs off that the app is simple, fully functional and compliant with `docs/SPEC.md`.
- `docs/baseline/tasks.md` shows `27 / 27` done and the final summary is delivered.

## Notes

- The pilot is part of the spec's acceptance criteria, not optional polish; at minimum, confirm real usage across several weeks covering recurring assignments, completions, swaps and reminders.
- Keep communication with the household in Spanish; treat their data as private.
