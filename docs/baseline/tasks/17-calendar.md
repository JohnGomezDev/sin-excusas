# 17 — Household calendar: weekly and monthly views with day detail

- **Phase:** 3 — Features
- **Depends on:** 15, 16 (reuses occurrence UI/hooks where useful)
- **Spec:** §6.7, §6.4.1, §6.4.3, §6.4.6, §2.2.5
- **User action required:** no

## Goal

Give every member a household-wide view of who does what: weekly and monthly calendars showing all members' occurrences with status (pending, completed, overdue, swapped), plus a day detail screen where occurrences can be completed/un-marked according to the member's role.

## Scope

- [x] `src/features/calendar/`:
  - `api.ts`: `fetchHouseholdOccurrences(fromDate, toDate)` selecting occurrences of the household joined with task name and assignee profile (id, full name, avatar). RLS already limits rows to the caller's household. Return fields: occurrence id, date, task, assignee, status, completed_at, is_from_swap, future/pending flags.
  - Hooks: `useHouseholdOccurrences(range)` keyed by range; invalidated by task 16/19/20/21 mutations and Realtime events.
  - Pure helpers in `lib/`: group occurrences by date and by member, compute day summaries for the month grid (counts per member or per status, overflow handling), navigation bounds within the generation window (current month + next two months; limit prev/next accordingly and show a subtle explanation when at the edge).
- [x] **Calendar tab** (`(tabs)/calendar`) with a segmented control **Semana / Mes**:
  - **Week view:** week strip Monday→Sunday for the selected week (es-CO labels, today highlighted, dots/counts for days with tasks), prev/next week arrows; below, the selected day's occurrences grouped by member (avatar + name + tasks with status badges) or a per-day list for the week. Selecting a day updates the detail; tapping a day can open the full day detail screen.
  - **Month view:** month grid (weeks starting Monday, adjacent-month days dimmed) where each day cell shows compact indicators of that day's tasks (e.g., colored dots/initials/mini-count respecting the "no magic colors" token rule); today highlighted; selected day highlighted; tapping a day opens the day detail screen (`(app)/day/[date]`). Prev/next month bounded to the window. Legend explaining badges/icons.
  - Both views read-only for the grid; loading skeleton, error with retry, empty state for days/periods without tasks, pull-to-refresh.
  - All members' occurrences visible with assignee names; swapped occurrences show the "Intercambiada" badge; completed vs pending vs overdue visually distinct (icon + text, not color alone).
- [x] **Day detail screen** `(app)/day/[date].tsx` (date param validated as `YYYY-MM-DD`; invalid → friendly not-found):
  - Header with long Spanish date and relative label ("Hoy", "Mañana", "Ayer" when applicable).
  - Occurrences grouped by member (or task) showing task, assignee, status badge, swapped badge.
  - Actions according to role and business rules:
    - Own pending occurrence **today** → "Completar" (same hook/RPC as task 16).
    - Completed occurrence **today** → "Desmarcar" available to its assignee or the admin; other members see it as read-only.
    - Admin cannot complete on behalf of others (no button).
    - Past or future days → read-only list.
  - **Admin-only entry point** for pending occurrences with date ≥ today: "Reasignar" and "Eliminar" actions (provided by task 19's override UI; if task 19 is not yet built, leave a clearly typed slot and complete the wiring in task 19).
  - Empty state ("No hay tareas para este día"), loading, error with retry.
- [x] All copy in `src/i18n/es.ts`; accessible labels on cells (e.g., "lunes 21 de diciembre, 3 tareas, 1 completada"), arrows with labels; responsive to small screens; no horizontal overflow.
- [x] Unit tests for calendar grid builders, bounds within the generation window and day-level grouping/summary calculations.

## Acceptance criteria

- Weekly and monthly views show the same data as the database for the whole household; all members and their statuses are visible to every member.
- Navigating weeks/months works within the generation window and does not show broken empty periods outside it.
- Completing/un-completing from the day detail behaves exactly as in "Hoy" (same server rules), and an admin can un-mark a member's completed occurrence only on that same day.
- Past and future days offer no completion actions; a regular member never sees admin override actions; the admin's override entry points are wired once task 19 is complete.
- Swapped occurrences display the "Intercambiada" badge; changes from swaps, assignments or completions appear without manual reload (Realtime) or on focus/pull-to-refresh.
- Grid helpers have passing unit tests; typecheck and lint pass.

## Notes

- "Today" for highlighting and overdue derivation is the business date in `America/Bogota` (task 12 helpers).
- Do not fetch the entire history: query only the visible range (week or month) plus a small buffer if needed.
- Month cells must remain readable with 6–7 members and several tasks per day; prefer compact counts/dots over listing names in the grid.
