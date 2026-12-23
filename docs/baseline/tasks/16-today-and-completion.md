# 16 — Today screen and occurrence completion

- **Phase:** 3 — Features
- **Depends on:** 15
- **Spec:** §6.4, §6.7, §2.2.6, §6.6
- **User action required:** no for coding; verify on device with test accounts

## Goal

Deliver the "Hoy" tab: the signed-in member's own tasks for the current business day in Bogotá, the upcoming days, overdue reminders, and the complete / un-complete actions wired to the RPCs from task 05.

## Scope

- [x] `src/features/occurrences/`:
  - `api.ts`: `fetchMyOccurrencesForDate(date)` (own occurrences joined with task name; include `is_from_swap`, status, completion fields), `fetchMyUpcomingOccurrences(fromDate, days)` (next 7 days), `fetchMyOverdueOccurrences(beforeDate, limit)` (pending with date < today), `completeOccurrence(id)`, `uncompleteOccurrence(id)` (RPCs).
  - Hooks: `useMyDay(date)`, `useMyUpcoming(fromDate)`, `useMyOverdue(beforeDate)`, `useCompleteOccurrence()`, `useUncompleteOccurrence()`; mutations invalidate own day/upcoming/overdue, household calendar range queries, swap-related keys and history/compliance keys (so every view stays consistent). Implements pending state per occurrence id to disable its button and prevent double submits; surface mapped Spanish errors (e.g., day changed while the screen was open → show error and refetch). Optimistic updates are optional — if used, roll back on error.
  - Helper: derive UI state `completed | pending | overdue` from the occurrence and the business date (never rely on device timezone).
- [x] "Hoy" screen (`src/features/occurrences/components/today-screen.tsx` rendered by `(tabs)/today.tsx`):
  - Header with today's date in Spanish (e.g., "lunes, 21 de diciembre") and a short greeting/name of the current member.
  - **Pending section** ("Por hacer"): task cards with task name, "Intercambiada" badge when `is_from_swap`, and a completion control (accessible button/checkbox "Marcar como completada"). Tapping calls the RPC and shows pending state; on success the item moves to completed.
  - **Completed section** ("Completadas"): task cards with completed marker and the time if useful, plus "Desmarcar" action (calls `uncompleteOccurrence`; the server allows only same-day; after midnight it fails with a clear Spanish message and the list refreshes).
  - **Overdue section** ("Atrasadas"): the member's past pending occurrences (read-only, explains they can no longer be marked; shows date). Limit to a reasonable number with a link to history/calendar. Do not offer a complete button.
  - **Upcoming section** ("Próximos días"): compact list of the next 7 days' own occurrences grouped by date (read-only; tapping may later open day detail).
  - Empty states: no tasks today ("No tienes tareas para hoy"), no upcoming ("Sin tareas próximas"), no overdue (hide the section).
  - Loading state, error state with retry, pull-to-refresh; screen reacts to Realtime invalidations (task 15) so changes made by swaps/admin show up automatically.
  - When the business day changes while the app is open (app returns to foreground after midnight, or pull-to-refresh), "today" must recompute and refetch.
- [x] All copy via `src/i18n/es.ts`; accessible labels and states (`accessibilityState={{ checked }}` on completion controls); touch targets ≥ 44 dp; visual distinction pending/completed/overdue beyond color (icons + text).
- [x] Unit tests for the UI-state derivation and day-change logic using fixed dates in `America/Bogota`.

## Acceptance criteria

- A member with tasks today sees them under "Por hacer"; tapping marks them completed and they move to "Completadas"; tapping "Desmarcar" returns them to pending — both persisted after app restart.
- Attempting to complete before/after the business day (simulate by changing household timezone or device clock rollover) is rejected by the server and shown as a clear Spanish message; no inconsistent UI state remains.
- The member sees "Intercambiada" on occurrences received via an accepted swap and can complete them like any own task.
- Overdue tasks are visible as read-only; completing them is not offered.
- Empty, loading, error and offline states all render correctly; double tapping the completion control cannot send two conflicting requests.
- Realtime or focus refresh updates the screen after a swap/assignment change made by another user.
- `npm run typecheck`, `npm run lint`, `npm test` pass.

## Notes

- Server-side rules from task 05 are authoritative; the client only shows actions that are valid for the current state.
- Admin un-marking of other members' completed tasks happens in the day detail view (task 17), not on this personal "Hoy" screen.
