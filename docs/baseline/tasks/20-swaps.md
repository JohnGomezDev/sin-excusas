# 20 — Swaps: proposal wizard, inbox/sent lists, detail and responses

- **Phase:** 3 — Features
- **Depends on:** 15, 16 (occurrence UI/hooks), 17 (day detail entry point)
- **Spec:** §6.5, §2.2.7, §6.6.2, §6.7.1
- **User action required:** no for coding; verification needs 3 test accounts and push notifications (task 22) for the full experience

## Goal

Let members trade two concrete occurrences of the same task: propose a barter by picking one of their own future pending occurrences and one eligible occurrence of another member, view received and sent requests, and accept, reject or cancel them.

## Scope

- [ ] `src/features/swaps/`:
  - `api.ts`: `listSwapCandidates(myOccurrenceId, targetUserId)` (RPC from task 06), `proposeSwap(myOccurrenceId, targetOccurrenceId)`, `respondToSwap(requestId, accept)`, `cancelSwap(requestId)`; queries `fetchSwapRequests()` returning the caller's requests (as requester or target, allowed by RLS) joined with task name and the other member's profile; `fetchSwapRequest(id)` for detail.
  - Hooks: `useSwapRequests()`, `useSwapRequest(id)`, `useSwapCandidates(...)`, mutations with pending states and invalidation of swaps lists/detail, household occurrences/calendar, day detail, today, history and compliance keys. Map backend errors (`REQUEST_INVALID`, `SWAP_IN_PROGRESS`, `DUPLICATE_TASK`, etc.) to Spanish via the shared error mapper; when a response is invalid because of revalidation, show the explanatory message and refresh the request (now `expired`).
  - Pure helpers: swap status → Spanish label/visual token; description builder ("Cena: tú haces el [fecha B] y [Nombre] hace el [fecha A]") using `es-CO` date formatting.
- [ ] **Entry points to propose a swap:**
  - On any own **pending** occurrence with date ≥ today (from Today's upcoming list, day detail for today/future, or an occurrence detail): action "Proponer intercambio" navigating to `(app)/swaps/new?occurrenceId=<id>`.
  - Do not show the action on completed, overdue, past or other members' occurrences.
- [ ] **Proposal wizard** `(app)/swaps/new.tsx`:
  - Step 1 — summary of my occurrence (task, date, "Intercambiar mi Cena del miércoles 24").
  - Step 2 — pick the other member (list of other household members; can show all and reveal an empty state if they have no eligible occurrences) and then choose one of their eligible occurrences of the **same task**, fetched through `listSwapCandidates` grouped by date in Spanish; candidates that would violate rules are already excluded by the server; if none, clear Spanish empty state ("[Nombre] no tiene cenas pendientes para intercambiar") and no continue button.
  - Step 3 — preview: "Tú harás Cena el [fecha de B] · [Nombre de B] hará Cena el [fecha tuya]" plus a short explanation that only those dates change; confirm button "Enviar solicitud" with pending state; success → go to the request detail (or swaps tab) with a success message; errors inline.
  - Handle invalid/stale occurrence ids (already swapped/completed) with a friendly message and navigation back.
- [ ] **Swaps tab** (`(tabs)/swaps`):
  - Segmented sections/tabs: **Recibidas** and **Enviadas** (or a combined list grouped by pending vs history). Pending requests first and visually highlighted; history (accepted, rejected, canceled, expired) below or in a second segment.
  - Each card: task name, my date ↔ their date, other member name/avatar, status badge, relative created time; pending received items indicate they need a response.
  - Empty states for no requests in each section; loading, error with retry, pull-to-refresh; updates via Realtime invalidation.
- [ ] **Request detail** `(app)/swaps/[id].tsx` (also the deep-link target from push notifications with `swapRequestId`):
  - Full summary of both occurrences (task, both dates, both members), status badge, timestamps, explanation of what accepting does.
  - Actions based on role and status:
    - Recipient + pending: "Aceptar" (confirmation dialog summarizing the exchange) and "Rechazar" (confirmation); pending states; prevent double submit.
    - Requester + pending: "Cancelar solicitud" (confirmation).
    - Terminal statuses: no actions, show status and, for `expired`, a short explanation that the dates or tasks changed.
  - If the request is not found or not visible (not a party / removed), show a friendly Spanish not-found screen.
- [ ] Calendar/occurrence markers: accepted swaps reflect the new assignees and the "Intercambiada" badge through existing invalidation; no direct swap request details are exposed to third parties.
- [ ] All copy in `src/i18n/es.ts`; accessible controls; keyboard/small-screen handling.

## Acceptance criteria

- Member A opens one of their future pending occurrences, proposes swapping it with one of Member B's occurrences of the same task (the candidate list shows only valid options), and sends the request; the request appears in A's "Enviadas" and B's "Recibidas".
- B accepts: both occurrences exchange assignees in the calendar/day view, both show "Intercambiada", the request becomes `aceptada` in history, and the original recurring rule keeps generating future occurrences unchanged.
- B rejects and A cancels work with confirmation and update both lists; a third member cannot see the request detail or its data.
- If the request becomes invalid between proposal and acceptance (simulate by completing/reassigning an occurrence in SQL or another device), accepting shows a clear message and marks the request `expirada` without modifying occurrences.
- Members with no eligible candidates see a clear empty state and cannot send invalid proposals; server validation errors are mapped to Spanish.
- Realtime/focus refresh keeps lists and calendar consistent; typecheck, lint and helper tests pass.

## Notes

- The server (task 06) is authoritative for eligibility, atomicity and expiration; the wizard only displays candidates returned by the server.
- Dates shown in the UI are formatted in `America/Bogota`; no time-of-day is used for swaps, only dates.
