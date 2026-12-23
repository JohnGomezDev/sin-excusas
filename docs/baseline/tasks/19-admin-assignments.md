# 19 — Admin: assignments, rules and occurrence overrides

- **Phase:** 3 — Features
- **Depends on:** 15, 17, 18
- **Spec:** §6.3, §6.2.2, §6.7, §2.2.4
- **User action required:** no

## Goal

Let the admin assign tasks to any member (including themselves) as weekly recurring rules or one-off dates, edit or delete rules with clear conflict feedback, and reassign or delete individual pending occurrences from the day detail view.

## Scope

- [x] `src/features/assignments/`:
  - `api.ts`: `fetchAssignments()` (rules with task name, assignee name/avatar, weekday or date), `createRecurringAssignment(taskId, assigneeId, weekday, startDate)`, `createOneOffAssignment(taskId, assigneeId, date)`, `updateAssignment(...)`, `deleteAssignment(id)`, `reassignOccurrence(occurrenceId, newAssigneeId)`, `deleteOccurrence(occurrenceId)`.
  - Hooks: `useAssignments()`, mutations with invalidation of assignments, tasks usage, occurrences/calendar, day detail, swaps and history keys. Handle structured conflict errors: parse the conflicting dates returned by the RPC and render them as a Spanish list (e.g., "Ya tiene Aseo asignado estos días: 21 dic, 28 dic, 4 ene").
  - Pure helpers: weekday options (ISO 1–7 → "Lunes…Domingo"), validation of required fields, formatting of conflict dates with `es-CO`.
- [x] **Assignments list screen** `(app)/admin/assignments/index.tsx`:
  - Two clearly separated sections or a filter: "Recurrentes" (task, assignee, "Todos los lunes", start date) and "Fechas específicas" (task, assignee, date). Each item shows actions: edit and delete.
  - "Nueva asignación" button; loading/empty/error states; empty copy inviting the admin to assign the first task; link/hint when there are no tasks yet (go to task catalog).
- [x] **Assignment form** `(app)/admin/assignments/new.tsx` and edit route `(app)/admin/assignments/[id].tsx`:
  - Selector de tarea (from `useTasks`; all active tasks), selector de integrante (all household members **including the admin themselves**, with avatar/name), tipo: "Se repite cada semana" vs "Fecha específica" (segmented control).
  - Recurring: weekday selector (Lunes–Domingo) + start date (defaults today; picker not before today for new rules) with preview text like "Aseo todos los lunes desde el 21 de diciembre".
  - One-off: date picker (today or future only, Spanish calendar/locale).
  - Use a date picker component compatible with the installed Expo SDK (`npx expo install @react-native-community/datetimepicker` or a custom picker built from the design system calendar grid) with accessible controls; dates handled as `YYYY-MM-DD` strings in `America/Bogota`.
  - Submit with pending state, prevent double submit, show server validation/conflict errors inline in Spanish; on success navigate back with list/calendar refreshed.
- [x] **Edit and delete rules:** edit prefills current values; helper text explains the effect ("Los cambios aplican desde hoy a las ocurrencias pendientes; las completadas y las intercambiadas no se modifican"). Delete confirmation explains that pending future occurrences from the rule will be removed while completed and swapped ones are kept. Handle conflict errors on edit (e.g., another occurrence already occupies that task/person/date).
- [x] **Occurrence overrides from the day detail** (wires the admin slot left in task 17):
  - On a pending occurrence with date ≥ today, the admin sees "Reasignar" and "Eliminar".
  - Reassign opens a member picker (all members) and calls `reassignOccurrence`; server errors such as duplicate task/person/day are shown in Spanish; explains that the occurrence becomes independent of its rule.
  - Delete asks for confirmation and calls `deleteOccurrence`.
  - Both actions update the calendar/day view immediately after success.
- [x] All copy in `src/i18n/es.ts`; admin-only route guards; accessible form controls; keyboard and small-screen handling.

## Acceptance criteria

- Admin assigns "Cena" every Wednesday to a member, "Almuerzo" on a specific future date to themselves, and the calendar/day views show the occurrences immediately within the generation window.
- Attempting to assign the same task to the same member on an overlapping date is rejected with a Spanish message listing the conflicting dates (recurring-vs-recurring, recurring-vs-one-off, one-off-vs-one-off, and conflicts with swapped/overridden occurrences).
- The same task can be assigned to different members on the same date without error.
- Editing a rule's assignee or weekday updates future pending linked occurrences, leaves completed and swapped/overridden occurrences untouched, and surfaces conflicts; deleting a rule removes only its future pending linked occurrences.
- From the day detail, the admin can reassign or delete a single pending occurrence; the occurrence detaches from its rule and further edits to the rule do not affect it.
- Past or completed occurrences offer no override actions; non-admins cannot access these screens or succeed on the RPCs.
- Loading, empty, error states present; unit tests for helpers pass; typecheck and lint pass.

## Notes

- All validations and effects are enforced by the RPCs from task 04 (and swap cascades from task 06); the client only reflects and explains them.
- Delete the previous day-detail placeholder slot after wiring so no dead UI remains.
