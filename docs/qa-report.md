# QA Report — Sin Excusas v1

- **Baseline task:** 25 (`docs/baseline/tasks/25-qa-and-e2e.md`)
- **Status:** **Done** — automated checks and manual E2E completed; task 24 branding/UX verification completed on device
- **Date:** 2026-12-22 (updated 2026-12-23)
- **Code under test:** current working tree on top of `326ac52` (QA fixes are uncommitted)

## Test environment

| Item | Value |
|---|---|
| Supabase (dev) | `sin-excusas-dev` (`vzabsukvdkbctyefyygs`, East US, free plan) |
| Expo SDK / React Native | SDK 58 / React Native 0.88 |
| Target device minimum | Android 8.0 (API 26) |
| Physical devices / Android versions | Physical Android devices — verified manually by the user (specific models/Android versions not provided in session) |
| Test accounts | 3 Google test accounts (Admin A, Member B, Member C per task 25 checklist) — verified by the user |
| Development build | Finished — EAS build `0dd5bd63-ae29-45c2-a51f-6427be327535`, profile `development` (includes Phase 3, branding and QA fixes). APK: <https://expo.dev/artifacts/eas/PuCCfJjGPc80YorhwFRCEFF7rbovX-0CU-gdT8tkti4.apk> (finished 2026-12-22 3:00 p.m.). |

## Automated checks

| Check | Result | Notes |
|---|---|---|
| `npm run typecheck` | Pass | Zero TypeScript errors. |
| `npm run lint` | Pass | ESLint via `expo lint`, no errors/warnings. |
| `npm test` | Pass | 16 suites, 80 tests passed. |
| `npx expo-doctor` | Pass | 20/20 checks passed. |
| `npx expo export --platform android` | Pass | Android bundle built successfully after QA fixes; no missing assets/modules. |
| Migrations sync | Pass | All 10 local migrations match remote dev project, including `20261222120000_qa_fixes_household_name_and_conflict_detection.sql` applied via `db:push`. |
| Generated DB types | Pass | Fresh `supabase gen types typescript` output matches `src/types/database.ts` (no schema/type drift; QA migration changes only constraints/function bodies). |
| `npm run test:db` | **Blocked by local Docker** | Supabase CLI's `test db --remote` requires Docker Desktop to run pg_prove; this machine has no Docker daemon. |
| pgTAP suite (Docker-free remote run) | Pass | Executed all 9 SQL test files (291 assertions) against the linked dev project via `supabase db query --remote` with transaction rollback; all passed, including new `09_qa_fixes.sql` regression tests. |
| Fresh development build (EAS) | Pass | Build `0dd5bd63-ae29-45c2-a51f-6427be327535` finished on 2026-12-22 and was installed/tested on the physical devices by the user. APK: <https://expo.dev/artifacts/eas/PuCCfJjGPc80YorhwFRCEFF7rbovX-0CU-gdT8tkti4.apk>. |
| Manual E2E checklist | Pass | Executed by the user on physical Android devices with 3 Google test accounts; all checklist areas confirmed successful; no additional defects reported. |

## Manual E2E checklist status

| Area | Status | Notes |
|---|---|---|
| Auth and onboarding | Passed | Confirmed manually by user (2026-12-23). |
| Catalog and assignments (admin) | Passed | Confirmed manually by user (2026-12-23). |
| Completion rules | Passed | Confirmed manually by user (2026-12-23). |
| Calendar and views | Passed | Confirmed manually by user (2026-12-23); swapped indicator and accessibility labels verified. |
| Swaps | Passed | Confirmed manually by user (2026-12-23). |
| Members and settings | Passed | Confirmed manually by user (2026-12-23). |
| Notifications | Passed | Confirmed manually by user (2026-12-23); permission explainer, channels, reminders and swap pushes verified. |
| History and resilience | Passed | Confirmed manually by user (2026-12-23). |
| Branding/UX on device (task 24) | Passed | Confirmed manually by user (2026-12-23); app icon, splash and notification icon verified on device. |

## Defects found and fixed

| # | Severity | Symptom | Root cause | Fix |
|---|---|---|---|---|
| 1 | Major | Editing an assignment showed the type selector ("Se repite cada semana" / "Fecha específica"), but switching type appeared to save successfully and left the rule unchanged. | `update_assignment` only updates fields of the existing kind; the UI still allowed changing `kind` on edit. | Disabled the kind selector when editing an existing assignment, exposed the disabled state to accessibility, and clarified the edit helper copy (`src/components/ui/segmented-control.tsx`, `src/features/assignments/components/assignment-form-screen.tsx`, `src/i18n/es.ts`). |
| 2 | Major | A transient background failure of the 60-second household refetch replaced the whole app with a full-screen error and unmounted in-progress forms. | `HouseholdProvider` treated any query error as fatal even while cached household data existed. | Only treat missing data + error as fatal; keep rendering cached household data on background refetch errors (`src/providers/household-provider.tsx`). |
| 3 | Major | Week/month calendar cells never showed "Intercambiada"; the legend advertised it but the grid could not match. | `DayDots` ignored `summary.swapped`; day labels omitted overdue/swapped counts. | Added an info-colored swap icon to day cells and legend, and extended day-cell accessibility labels with overdue/swapped counts (`src/features/calendar/components/calendar-screen.tsx`, `src/features/calendar/lib/calendar.ts`, `src/i18n/es.ts`, `tests/calendar.test.ts`). |
| 4 | Major | Admin could choose assignment dates outside the generation window, creating occurrences that were invisible in the bounded calendar. | Form validation only rejected past dates; date pickers allowed ±12 months. | Limited recurring start date and one-off date to the generation window in validation and date picker; added copy and unit tests (`src/features/assignments/lib/assignment-form.ts`, `src/features/assignments/components/assignment-form-screen.tsx`, `src/features/assignments/types/assignment.types.ts`, `tests/assignment-form.test.ts`). |
| 5 | Major | Editing a recurring rule whose occurrence for today was already completed failed with `CONFLICT_DATES`. | Conflict detection excluded only pending occurrences linked to the edited rule, counting the preserved completed row as a conflict. | New migration excludes linked occurrences of the edited assignment on/after today from conflict checks (completed rows are preserved and the unique constraint prevents duplicates) (`supabase/migrations/20261222120000_qa_fixes_household_name_and_conflict_detection.sql`, applied to dev; covered by `supabase/tests/database/09_qa_fixes.sql`). |
| 6 | Minor | Assignments screen showed the "Primero crea una tarea" empty state when the task list request failed. | `tasksQuery.isError` was not handled separately from an empty task list. | Added error banner + retry state for tasks query failure (`src/features/assignments/components/assignments-screen.tsx`). |
| 7 | Minor | Reassign-occurrence modal showed an empty list while members were loading or if loading failed. | Members query state was ignored in `OccurrenceOverrideActions`. | Added loading, error-with-retry and no-other-member states (`src/features/assignments/components/occurrence-override-actions.tsx`, `src/i18n/es.ts`). |
| 8 | Minor | Last tapped notification response was never cleared, so a JS/root remount could route again. | `getLastNotificationResponseAsync` result was not cleared after handling. | Call `clearLastNotificationResponseAsync` after handling the last response (`src/providers/notification-provider.tsx`). |
| 9 | Minor | Android notification permission was requested immediately after joining without the brief Spanish explanation required by spec §6.6.5 / task 22. | Auto-request effect invoked `requestPermissionsAsync` directly. | Added an explanatory modal ("Activa las notificaciones", explanation, "Ahora no" / "Activar notificaciones") before invoking the system permission prompt (`src/providers/notification-provider.tsx`, `src/i18n/es.ts`). |
| 10 | Minor | Household name limit was 50 in UI/baseline but 80 in the DB constraint/RPC. | Initial migration used 80. | New migration aligns the DB constraint and RPC to trimmed 1–50 chars (`supabase/migrations/20261222120000_qa_fixes_household_name_and_conflict_detection.sql`, applied to dev; covered by `supabase/tests/database/09_qa_fixes.sql`). |

## Open blockers and next steps

1. Task 24 and task 25 are complete and marked `done`.
2. Next: task 26 — create the production Supabase project (`sin-excusas-prod`), configure production Google OAuth/EAS env vars, apply migrations, deploy `send-push` + Vault/cron, build the production APK and run the production smoke test.
3. Then task 27 — onboard the real household, run the monthly pilot, fix any issues and complete final sign-off.
4. Optional: install Docker Desktop if you want `npm run test:db` to run directly; the equivalent pgTAP suite already passed via `supabase db query --remote` (291 assertions).

## Accepted limitations

- Expo Go is unsupported: push notifications and Google OAuth require a development/production build.
- Manual QA evidence was confirmed by the user; exact device models/Android build numbers were not itemized in this report.
