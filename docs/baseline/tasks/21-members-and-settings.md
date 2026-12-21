# 21 — Members, invite code, expulsion and reminder-hour settings

- **Phase:** 3 — Features
- **Depends on:** 15
- **Spec:** §6.1, §6.1.4, §6.1.5, §6.6.1, §7.2, §4.2
- **User action required:** no

## Goal

Complete the household administration UI: everyone can see who belongs to the household; the admin can share and regenerate the invite code, expel members (with clear consequences and conflict handling), and choose the daily reminder hour.

## Scope

- [ ] `src/features/members/`:
  - `api.ts`: `fetchMembers()` (profiles joined with `household_members`: id, full name, email, avatar, role, joined_at), `regenerateInviteCode()`, `expelMember(userId)`, plus reminder-hour mutation `setReminderHour(hour)` (in `features/household` if preferred).
  - Hooks: `useMembers()`, `useRegenerateInviteCode()`, `useExpelMember()`, `useSetReminderHour()` with invalidation of members/household queries. Expulsion errors such as `EXPULSION_CONFLICT` include task/date details: parse and show them clearly in Spanish so the admin knows what to resolve first.
  - Helpers: format reminder hour 0–23 as Spanish 12-hour label ("12:00 m.", "7:00 a. m.", "8:00 p. m."); role labels ("Administrador" / "Integrante").
- [ ] **Admin hub** (`(tabs)/admin`): finish the sections started in task 18: "Tareas", "Asignaciones", "Hogar" (members, invite code, reminder hour). Ensure no placeholders remain in the hub.
- [ ] **Household admin screen** `(app)/admin/household.tsx`:
  - **Members section:** list with avatar, name, email, role badge; the admin cannot expel themselves (no action on their own row). Each non-admin member has an "Expulsar" action with a destructive confirmation dialog explaining: loses access immediately, their pending swap requests are canceled, their assignment rules and future pending tasks are removed, tasks received via swaps revert to their previous owner, completed history is kept. If the server blocks the expulsion due to a conflict, show the returned task/date details in Spanish and keep the member.
  - **Invite code card:** shows the 8-character code prominently, with "Copiar código" (use `expo-clipboard`, installed with `npx expo install expo-clipboard`) and "Compartir" (React Native `Share` to send via WhatsApp/etc., message in Spanish including the code and a short invitation text). "Regenerar código" with confirmation warning that the previous code stops working immediately; pending state; updates the displayed code. Only the admin can see the code.
  - **Reminder hour section:** selector for hour 0–23 displayed in Spanish 12-hour format (e.g., modal/list or wheel; default current value, initially 12:00 m.), save button with pending state, success feedback, helper text: "Recibirás un solo resumen al día con tus tareas pendientes; si no tienes tareas pendientes, no se envía." Explain that changes take effect from the next applicable hour and never produce two reminders in one day. Server validates admin role and range.
- [ ] **Read-only members list for all members:** in `Ajustes` (settings) show the household name, the caller's role, and the household members (avatar, name, role) so every member can see who is in the household. Admin-only cards (invite code, reminder hour, expel) are not visible to regular members and their routes redirect away.
- [ ] Confirm expelled user experience: after expulsion, the affected device returns to onboarding on the next refresh/realtime event and cannot see household data (integration check with tasks 14/15).
- [ ] All copy in `src/i18n/es.ts`; accessible controls; loading/empty/error states; pull-to-refresh on member lists.

## Acceptance criteria

- The admin copies and shares the invite code; after regenerating, the old code is rejected when a new user tries to join and the new one works.
- Expelling a member with ordinary future tasks succeeds after confirmation; the member disappears from lists, their future pending tasks and pending swaps are gone, completed history remains, and their device is sent back to onboarding.
- When expulsion is blocked by a swap-reversion conflict, the admin sees the specific task and date(s) returned by the server; after resolving the conflict (e.g., deleting/reassigning that occurrence in task 19), retrying succeeds.
- The admin changes the reminder hour (e.g., from 12:00 m. to 7:00 p. m.); the value persists and is reflected after reload; a regular member sees no controls and cannot call the RPC successfully.
- Regular members see the member list in Ajustes but never the invite code card, reminder-hour controls, or expulsion actions; direct navigation to admin routes redirects away.
- Helpers for hour/role formatting have unit tests; typecheck and lint pass.

## Notes

- The admin cannot expel themselves; there is no role transfer or household deletion in v1.
- Push token cleanup on sign-out is handled in task 22; no email is sent by the app for invitations (the admin shares the code manually).
