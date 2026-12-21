# 15 — App shell: tabs by role, Realtime invalidation, profile and sign-out

- **Phase:** 2 — App foundations
- **Depends on:** 14
- **Spec:** §4.2, §6.7, §7.2, §6.1.5
- **User action required:** no

## Goal

Build the authenticated app shell: role-aware bottom tabs, placeholder destinations for upcoming features, live updates through Supabase Realtime, and the basic profile/sign-out area. After this task the navigation skeleton of the whole app exists.

## Scope

- [ ] Route structure under `src/app/(app)/`:
  - `_layout.tsx` with a Tabs navigator (native feel, light theme, clear active state, Spanish labels, icons from one family):
    - **Hoy** → `(tabs)/today` (placeholder until task 16)
    - **Calendario** → `(tabs)/calendar` (placeholder until task 17)
    - **Intercambios** → `(tabs)/swaps` (placeholder until task 20)
    - **Administrar** → `(tabs)/admin` — rendered **only when `isAdmin`** (task 15 must ensure non-admins never see the tab nor can navigate to admin routes)
    - **Ajustes** → `(tabs)/settings` (basic profile + sign out now; extended in task 21)
  - Stack for non-tab screens (day detail, forms, detail pages) added as features arrive; configure headers consistently via theme tokens.
  - Guard admin routes server-side is already enforced by RPCs; on the client, redirect non-admins away from admin screens (`href: null`/conditional tab or redirect).
- [ ] Placeholders for pending tabs using the `EmptyState` primitive ("Próximamente") so navigation works end to end before features land.
- [ ] **Realtime invalidation** (`src/providers/realtime-provider.tsx` or a hook `use-household-realtime.ts`):
  - Migration adding the household-scoped tables (`household_members`, `households`, `tasks`, `assignments`, `occurrences`, `swap_requests`) to the `supabase_realtime` publication (full row data not required; only need change events). Verify RLS applies to Realtime so users only receive events for rows they can see.
  - Subscribe to `postgres_changes` (filtered by `household_id` where the table has it) and invalidate the relevant TanStack Query keys on any event (debounced/batched to avoid storms).
  - Handle channel reconnection/cleanup on unmount/sign-out; while disconnected, existing refetch-on-focus/app-active behavior remains the fallback.
  - Special case: changes in `household_members` affecting the current user (removed/expelled, role) must refresh the household context so guards redirect correctly.
- [ ] **Basic settings/profile screen** (`Ajustes`): Google avatar, full name, email, role label ("Administrador" / "Integrante"), household name, and a "Cerrar sesión" action with confirmation (Alert acceptable). Sign-out clears the TanStack Query cache, cancels subscriptions, and returns to login. Leave room for the sections added in task 21 (members, invite code, reminder hour).
- [ ] Global error boundary / fallback UI in Spanish; offline/network error banner or inline state when queries fail, with retry.
- [ ] Status bar configured for the light theme; consistent screen padding and safe areas across tabs.

## Acceptance criteria

- An admin sees all five tabs; a regular member sees four (no "Administrar") and is redirected away if navigating directly to an admin route by URL.
- Tab placeholders render without errors on the development build; switching tabs is instant and state is preserved where expected.
- A change made in the database/another device (e.g., new occurrence inserted or assignee changed via SQL in dev) is reflected in an already open screen without manual reload (once the consuming feature queries exist; validate with a query key log or the first implemented feature).
- Signing out clears cached data (no previous household data flashes on next login) and goes to the login screen.
- Typecheck, lint and tests pass.

## Notes

- Do not put business data in a global store: Realtime only invalidates queries; TanStack Query remains the cache.
- Keep the tab count consistent with the final screens; labels and icons live in the i18n/theme modules.
- Realtime is an enhancement: the app must still work if the socket disconnects (refetch on focus, pull-to-refresh).
