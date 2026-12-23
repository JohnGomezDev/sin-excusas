# 14 — Household onboarding: create a household or join with a code

- **Phase:** 2 — App foundations
- **Depends on:** 13
- **Spec:** §6.1, §2.2.2, §4.2
- **User action required:** no for coding; verification needs 2 Google test accounts

## Goal

After signing in, a user without a household can create one (becoming its admin) or join an existing one with an 8-character invite code. Provide the household/membership context that the rest of the app consumes, and route users according to whether they belong to a household.

## Scope

- [x] `src/features/household/`:
  - `api.ts`: `fetchMyHousehold()` (household + caller role + member count from the tables/RPC defined in task 03), `createHousehold(name)`, `joinHousehold(code)` (RPC calls); types from `src/types`.
  - Hooks: `useMyHousehold()` (query keyed per user), `useCreateHousehold()`, `useJoinHousehold()` with invalidation of the household query and related keys on success.
  - Pure helpers in `lib/`: invite-code input normalization (trim, uppercase, strip spaces) and validation (length 8, allowed alphabet), household name validation (1–50 chars trimmed).
- [x] `src/providers/household-provider.tsx`:
  - Depends on auth user. States: `loading`, `no-household`, `in-household`, `error` (with retry).
  - Exposes: `household`, `membership` (role), `isAdmin`, `members` (or a separate `useMembers()` query), `refresh()`.
  - On sign-out or user change, clear cached household data; when the membership disappears (e.g., user was expelled) transition to `no-household` and clear household-scoped queries.
- [x] Routing (`src/app/_layout.tsx` guards + route groups):
  - Signed out → `(auth)/login`.
  - Signed in without household → `(onboarding)` group only.
  - Signed in with household → `(app)` group only (placeholder screens until tasks 16+).
  - Avoid redirect loops; use protected route guards driven by provider state, with splash/loading UI while context loads.
- [x] Screens:
  - `(onboarding)/index.tsx` (welcome): app name, brief Spanish explanation, two clear actions: "Crear un hogar" and "Unirme con un código". Shows the signed-in Google account (name/email + avatar) and a "Cerrar sesión" option.
  - `(onboarding)/create-household.tsx`: household name field (with sensible example placeholder), submit button with pending state, server errors mapped to Spanish (e.g., already in a household), on success navigates automatically to `(app)`.
  - `(onboarding)/join-household.tsx`: invite code field (8 chars, auto-uppercase, one-time-code friendly, helper text), submit, error states: invalid code → clear Spanish message; already in a household; network error with retry; on success navigates to `(app)`.
  - Onboarding layout with headers/back navigation consistent with the design system.
- [x] Expelled-user flow: after expulsion (tasks 07/21), the next refresh/focus/realtime event moves the user back to onboarding (no stale access); verify no cached household data remains visible.
- [x] All copy in `src/i18n/es.ts`; loading/empty/error states; accessible labels; keyboard handling (`KeyboardAvoidingView`, submit on keyboard done).

## Acceptance criteria

- User A signs in, creates a household with a name, and lands in the app (placeholder) with admin role; the invite code is visible later in task 21.
- User B signs in with another Google test account, enters the code (with spaces/lowercase normalized) and joins as member; an invalid code shows the Spanish error; User B cannot create or join a second household.
- Restarting the app keeps the user in the app section; signing out returns to login and clears cached household data.
- When a member is removed from `household_members` (simulate via SQL in dev), the app returns to onboarding after refresh/realtime.
- Unit tests for the invite-code and household-name helpers pass; typecheck and lint pass.

## Notes

- The join code is case-insensitive on input, stored/displayed uppercase.
- The app has a single household per user at a time; there is no "leave household" action for members or admin in v1.
