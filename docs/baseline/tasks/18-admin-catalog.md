# 18 — Admin: task catalog management

- **Phase:** 3 — Features
- **Depends on:** 15
- **Spec:** §6.2, §2.2.3, §6.3
- **User action required:** no

## Goal

Allow the admin to manage the household's task catalog: list active tasks, create tasks, rename them and delete (archive) them with confirmation and clear consequences.

## Scope

- [ ] `src/features/tasks/`:
  - `api.ts`: `fetchTasks()` (active tasks of the household, with usage info if cheap, e.g., count of rules), `createTask(name)`, `renameTask(id, name)`, `deleteTask(id)` RPCs.
  - Hooks: `useTasks()`, `useCreateTask()`, `useRenameTask()`, `useDeleteTask()`; invalidate tasks and all dependent keys (assignments, occurrences/calendar, swaps) after mutations.
  - Pure validation helper: trimmed name, 1–50 chars, duplicates handled by server error mapping.
- [ ] **Admin area entry point:** the "Administrar" tab shows an admin hub listing sections ("Tareas", "Asignaciones", "Integrantes y hogar" — the latter added in task 21; sections may show placeholders until their task is done). This task creates the hub and the tasks section; it must not be reachable by non-admins.
- [ ] **Task list screen** `(app)/admin/tasks/index.tsx`:
  - List of active tasks (name, optional small usage hint), pull-to-refresh, loading/empty/error states.
  - Empty state with call to action "Crea la primera tarea" and examples (Aseo, Cena, Almuerzo, Desayuno, Lavar ropa…).
  - "Nueva tarea" button opening the create form/modal.
  - Each row offers rename and delete actions (accessible icon buttons or menu).
- [ ] **Create / rename UI:** text field with character counter/limit, submit pending state, keyboard handling, error mapping (duplicate name → "Ya existe una tarea con ese nombre", etc.), success feedback and list refresh. Renaming is reflected across existing occurrences and history (server behavior).
- [ ] **Delete confirmation:** destructive dialog explaining consequences in Spanish: the task will be archived and removed from the catalog, its assignment rules and future pending occurrences will be deleted, pending swap requests involving it will be canceled, and completed history is kept. Requires explicit confirmation; pending state; errors shown inline; on success list refreshes and calendar invalidates.
- [ ] On-screen copy all from `src/i18n/es.ts`; accessibility labels for icon-only buttons.

## Acceptance criteria

- The admin creates tasks, sees them listed, renames one (calendar/history shows the new name), and deletes one after confirming; consequences match the server rules from task 04/06 (future pending occurrences gone, completed history remains, pending swaps expired).
- Duplicate names, empty names and names over 50 characters show clear Spanish validation messages; the form cannot be double-submitted.
- A non-admin cannot access the admin hub or these screens by navigation or direct route URL.
- Loading, empty, error and offline states are handled; typecheck, lint and tests pass.

## Notes

- Deleted tasks are archived server-side (`is_archived`); they are not shown in the catalog but their names remain in historical occurrences.
- Do not build assignment creation here; task 19 covers it and will consume this task's task-list hooks.
