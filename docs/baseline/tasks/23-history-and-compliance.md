# 23 — History and compliance screen

- **Phase:** 3 — Features
- **Depends on:** 10, 15
- **Spec:** §6.4.8, §6.7, §2.2.6
- **User action required:** no

## Goal

Show the household's compliance history: for a selected week or month, how many due tasks each member completed vs. missed, with a detail view of the occurrences behind the numbers. Visible to every member.

## Scope

- [ ] `src/features/history/`:
  - `api.ts`: `fetchCompliance(from, to)` calling the RPC from task 10; detail via `fetchHouseholdOccurrences(from, to)` (reuse the calendar API/hook from task 17) or a dedicated query returning task, date, assignee, status, completed_at, is_from_swap.
  - Hooks: `useCompliance(from, to)`, `useHouseholdHistoryDetail(from, to)` with query keys registered in `query-keys.ts`; invalidate on completion/un-completion, assignments, swaps, expulsions and task archive mutations (also via Realtime).
  - Helpers: period navigation for weeks (Monday–Sunday) and months using task 12 date helpers in `America/Bogota`; current period by default; future periods disallowed (or shown empty with an explanatory state); percentage formatting (e.g., "83 %", `—` when there are no due occurrences).
- [ ] **History screen** `(app)/history.tsx` (accessible from `Ajustes` for everyone and from the "Atrasadas" section link in Hoy or day/calendar screens):
  - Period controls: segmented **Semana / Mes**, prev/next arrows bounded to not go beyond the current period, period label in Spanish ("21 – 27 de diciembre de 2026", "Diciembre de 2026").
  - **Summary per member** (everyone in the household, including those with zero due tasks): avatar, name, role badge if admin, compliance percentage, "X de Y completadas", "Z sin completar" (missed/overdue), and a progress bar/indicator. Percentages are text-based too (not color-only).
  - **Member detail:** tapping a member expands or opens a detail list (`(app)/history/member/[userId].tsx` or an inline expandable section) with the period's occurrences grouped by date: task name, date, status (completada / no completada / vencida / pendiente de hoy), swapped badge when applies, completion time if completed. Only occurrences up to the current business date count as due; future occurrences are not listed for the period.
  - Explanation note in Spanish about how compliance is calculated ("Se calcula sobre las tareas cuya fecha ya pasó o es hoy").
  - Loading, empty (no due tasks in the period), error with retry, pull-to-refresh; updates after Realtime invalidation.
- [ ] Ensure completed history remains visible for archived/deleted tasks (task name preserved server-side) and for occurrences affected by swaps (new assignee is credited; badge indicates it came from a swap).
- [ ] All copy in `src/i18n/es.ts`; accessibility labels for period arrows and progress indicators.

## Acceptance criteria

- For a seeded period with known data (e.g., 3 due tasks for a member, 2 completed), the screen shows 67 % (or the equivalent rounded value returned by the server), "2 de 3 completadas" and "1 sin completar", matching the database.
- Navigating weeks and months updates the numbers and labels in Spanish; future periods beyond the current one cannot be selected.
- Tapping a member shows the underlying occurrences with correct dates, statuses and task names; an occurrence received via swap is credited to its current assignee and marked as swapped.
- Completing/un-completing a task today or accepting a swap updates the history numbers on refresh/Realtime.
- Regular members can view the history of all household members; loading/empty/error states exist; helper tests pass; typecheck and lint pass.

## Notes

- Numbers come from the SQL compliance RPC (task 10); the client does not recompute totals from downloaded rows.
- "Vencida" is derived; the server returns due/completed/missed counts already restricted to occurrences whose date is today or earlier.
