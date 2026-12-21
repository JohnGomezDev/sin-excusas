# Implementation Task Baseline — Sin Excusas

This index breaks the development of **Sin Excusas v1** into ordered, self-contained tasks. Completing **every task** in this list results in a fully functional Android APK that satisfies [`../SPEC.md`](../SPEC.md). The product spec is the source of truth; each task references the spec sections it implements.

- **Task files:** [`./tasks/`](./tasks/) — one Markdown file per task (`NN-kebab-case.md`).
- **Overall progress:** `9 / 27` tasks done.

## How to use this baseline

1. Pick the next task whose dependencies are marked `done` (respect the order unless a dependency allows parallel work).
2. Read the task file, the referenced spec sections, and `AGENTS.md` before changing anything.
3. Mark the task `in progress` in the status column below when you start, and `done` only when its acceptance criteria are met and the required checks pass.
4. If a task reveals an ambiguity or requires changing a business rule, stop and ask the user before modifying `SPEC.md` or the task scope.
5. Tasks marked **👤 user** require a manual action from the user (accounts, credentials, installing an APK on a phone, pilot usage). Prepare exact instructions for the user and wait for confirmation before continuing the dependent parts.

**Status legend:** `todo` · `in progress` · `blocked` (state why) · `done`

## Task index

### Phase 0 — Foundation

| # | Task file | Summary | Depends on | Spec | Status |
|---|---|---|---|---|---|
| 01 | [`01-project-bootstrap.md`](./tasks/01-project-bootstrap.md) | Git repo, Expo + TypeScript scaffold, app config, tooling, README | — | §3.1, §3.2, §3.5, §9 | done |
| 02 | [`02-eas-dev-build.md`](./tasks/02-eas-dev-build.md) | EAS project link, env vars, FCM credentials, first development build on device (**👤 user**) | 01 | §3.4, §3.5, §8.2 | blocked (EAS login / device) |

### Phase 1 — Backend (Supabase)

| # | Task file | Summary | Depends on | Spec | Status |
|---|---|---|---|---|---|
| 03 | [`03-supabase-households.md`](./tasks/03-supabase-households.md) | Supabase CLI workflow, profiles, households, members, invite codes, onboarding RPCs, RLS | 01 | §6.1, §7.1, §7.2 | done |
| 04 | [`04-tasks-assignments-occurrences.md`](./tasks/04-tasks-assignments-occurrences.md) | Task catalog, assignments, occurrences, generation window, admin RPCs, duplicate rule, RLS | 03 | §6.2, §6.3, §6.7, §7.2 | done |
| 05 | [`05-completion.md`](./tasks/05-completion.md) | Complete/uncomplete occurrence RPCs and business-day rules | 04 | §6.4, §6.7 | done |
| 06 | [`06-swaps.md`](./tasks/06-swaps.md) | Swap requests schema, propose/respond/cancel RPCs, revalidation, expiration, history | 04, 05 | §6.5, §7.2 | done |
| 07 | [`07-member-expulsion-and-settings.md`](./tasks/07-member-expulsion-and-settings.md) | Expel member (with swap reversion and conflict block), reminder-hour and household settings RPCs | 03, 04, 05, 06 | §6.1.5, §6.6.1, §6.3.7 | done |
| 08 | [`08-push-backend.md`](./tasks/08-push-backend.md) | `send-push` Edge Function, push tokens, reminder log, hourly cron, swap notifications | 06, 07 | §6.6, §3.3, §3.4 | done |
| 09 | [`09-backend-tests.md`](./tasks/09-backend-tests.md) | SQL/RLS/RPC/constraint test suite and edge-case verification | 03–08 | §7.2, §8.3 | done |
| 10 | [`10-history-and-db-types.md`](./tasks/10-history-and-db-types.md) | Compliance/history data access and generated TypeScript database types | 04, 05, 09 | §6.4.8, §6.7 | done |

### Phase 2 — App foundations and authentication

| # | Task file | Summary | Depends on | Spec | Status |
|---|---|---|---|---|---|
| 11 | [`11-design-system-and-copy.md`](./tasks/11-design-system-and-copy.md) | Theme tokens, UI primitives, Spanish copy module `src/i18n/es.ts`, Jest setup | 01 | §9, AGENTS UI guidelines | todo |
| 12 | [`12-data-layer-and-auth-infra.md`](./tasks/12-data-layer-and-auth-infra.md) | Supabase client with secure storage, date/business-day helpers, error mapping, query keys, providers, unit tests | 10, 11 | §3.2, §6, §7.1, §9 | todo |
| 13 | [`13-auth-and-login.md`](./tasks/13-auth-and-login.md) | Auth provider, Google OAuth (PKCE) flow, login screen, route guards, sign out | 11, 12 | §7.1, §9 | todo |
| 14 | [`14-household-onboarding.md`](./tasks/14-household-onboarding.md) | Create household and join-with-code screens, household/membership provider | 13 | §6.1, §2.2.2 | todo |
| 15 | [`15-app-shell.md`](./tasks/15-app-shell.md) | Tab navigation by role, Realtime invalidation, profile/sign-out, error boundaries | 14 | §4.2, §6.7, §7.2 | todo |

### Phase 3 — Features

| # | Task file | Summary | Depends on | Spec | Status |
|---|---|---|---|---|---|
| 16 | [`16-today-and-completion.md`](./tasks/16-today-and-completion.md) | "Hoy" screen, complete/uncomplete actions, overdue display | 15 | §6.4, §6.7 | todo |
| 17 | [`17-calendar.md`](./tasks/17-calendar.md) | Weekly and monthly household calendar with day detail and status | 15 | §6.7 | todo |
| 18 | [`18-admin-catalog.md`](./tasks/18-admin-catalog.md) | Admin task catalog: create, rename, delete (archive) | 15 | §6.2 | todo |
| 19 | [`19-admin-assignments.md`](./tasks/19-admin-assignments.md) | Admin assignments: recurring/one-off rules, edits, conflicts, occurrence overrides | 15, 17, 18 | §6.3 | todo |
| 20 | [`20-swaps.md`](./tasks/20-swaps.md) | Swap proposal wizard, inbox/sent, detail, accept/reject/cancel | 15 | §6.5 | todo |
| 21 | [`21-members-and-settings.md`](./tasks/21-members-and-settings.md) | Members list, invite code share/regenerate, expel member, reminder hour | 15 | §6.1, §6.6.1 | todo |
| 22 | [`22-notifications-client.md`](./tasks/22-notifications-client.md) | Push permission, channels, token registration, tap navigation, foreground handling | 13, 15 | §6.6 | todo |
| 23 | [`23-history-and-compliance.md`](./tasks/23-history-and-compliance.md) | History/compliance screen per member and period | 10, 15 | §6.4.8 | todo |
| 24 | [`24-branding-and-ux-polish.md`](./tasks/24-branding-and-ux-polish.md) | App icon/splash/notification icon, accessibility and UI polish pass | 16–23 | §9 | todo |

### Phase 4 — Quality, release and acceptance

| # | Task file | Summary | Depends on | Spec | Status |
|---|---|---|---|---|---|
| 25 | [`25-qa-and-e2e.md`](./tasks/25-qa-and-e2e.md) | Full unit/DB test pass, manual E2E checklist on dev builds with 3+ accounts, bug fixes | 16–24 | §8.3, §2.3 | todo |
| 26 | [`26-production-release.md`](./tasks/26-production-release.md) | Production Supabase project, prod env/credentials, production APK, install on household devices (**👤 user**) | 25 | §3.5, §8.1, §8.2 | todo |
| 27 | [`27-household-pilot.md`](./tasks/27-household-pilot.md) | Onboard the real household, run the pilot, fix issues, final acceptance (**👤 user**) | 26 | §2.3, §8.3 | todo |

## Dependency overview

```text
01 ──► 02
 │
 └──► 03 ──► 04 ──► 05 ──► 06 ──► 07 ──► 08 ──► 09 ──► 10
              │                    │
              └────────────────────┴──► 12 ──► 13 ──► 14 ──► 15 ──┬──► 16 ──┐
11 ─────────────────────────────────────┘                          ├──► 17 ──┤
                                                                   ├──► 18 ──► 19
                                                                   ├──► 20 ──┤
                                                                   ├──► 21 ──┼──► 24 ──► 25 ──► 26 ──► 27
                                                                   ├──► 22 ──┤
                                                                   └──► 23 ──┘
```

Notes:

- The backend chain (`03`–`10`) and the app foundation (`11`) can be worked in parallel after `01`.
- Features `16`–`23` only require `15` plus the backend tasks listed in each file; they can be implemented in any order once their dependencies are done.
- `02` (development build) is needed before verifying Google login and push notifications on a physical device; it can run in parallel with backend work after `01`.
- Nothing in Phase 4 can be skipped: the app is not "done" until `27` is complete.

## Manual user checkpoints (👤)

The user performs these actions manually; agents must give clear, step-by-step instructions and never ask for secrets in chat:

| Checkpoint | Task | What the user does |
|---|---|---|
| Expo/EAS login | 02 | Create Expo account (done), run `eas login` on their terminal, install dev APK on phone |
| Google OAuth test users | 13 | Ensure household Google emails are listed as test users (done in setup; update if needed) |
| Device testing | 13, 20, 22, 25 | Use test Google accounts and a physical Android 8.0+ phone; accept notification permission |
| Production project | 26 | Create the production Supabase project, register production credentials if needed, install the final APK |
| Pilot | 27 | Invite the real household, use the app for at least one monthly cycle, report issues |
