# 11 — Design system, UI primitives and Spanish copy

- **Phase:** 2 — App foundations
- **Depends on:** 01
- **Spec:** §9; `AGENTS.md` (UI guidelines, Language policy)
- **User action required:** no

## Goal

Create the shared visual foundation and copy module for the app: light-theme design tokens, reusable accessible UI primitives, and the centralized Spanish (Colombia) copy file with a small typed helper. No feature screens yet.

## Scope

- [x] Read the `mobile-android-design` and `vercel-react-native-skills` skills before implementing; apply their principles in React Native (no Compose/Kotlin).
- [x] `src/constants/theme.ts`:
  - Color palette for a light theme: primary, primaryPressed/container, background, surface, surfaceVariant, textPrimary, textSecondary, textOnPrimary, border, divider, success, warning, danger, info, plus status colors for pending/completed/overdue/swapped.
  - Spacing scale (4-based), radii, typography scale (sizes, line heights, weights), elevation/shadow tokens, minimum touch target (44), screen padding.
  - Tokens only; components must not use raw hex colors or magic spacing numbers.
- [x] `src/i18n/es.ts`:
  - Nested objects by area: `common`, `auth`, `onboarding`, `today`, `calendar`, `tasks`, `assignments`, `occurrences`, `swaps`, `members`, `settings`, `history`, `notifications`, `errors`.
  - Parameter interpolation (`{name}`, `{date}`, `{count}`) plus a tiny typed helper `formatMessage(template, params)` (pluralization handled simply where needed, e.g., `1 tarea` / `2 tareas`).
  - Error-code → user message map for every backend error code defined in tasks 03–08 (e.g., `NOT_TODAY`, `DUPLICATE_TASK`, `SWAP_IN_PROGRESS`, `EXPULSION_CONFLICT`, `NOT_ADMIN`, `INVALID_INVITE_CODE`, …), with a generic fallback.
  - Natural Colombian Spanish; preserve the spec vocabulary (Hogar, Integrante, Intercambio, Tarea, Ocurrencia avoided in UI — use "tarea"/"turno" naturally), no hardcoded Spanish strings anywhere else in the app.
- [x] Reusable primitives in `src/components/ui/` (named exports, one component per file, kebab-case files, props typed):
  - `Screen` (safe-area aware, background, optional scroll behavior)
  - `AppText` / text variants (title, subtitle, body, caption, label)
  - `Button` (variants: primary, secondary, ghost, destructive; sizes: default, small; `loading`, `disabled`, optional icon; prevents double press while pending)
  - `IconButton` (accessibility label required)
  - `TextField` (label, error, helper text, optional multiline; handles focus state)
  - `Card`, `SectionHeader`, `Divider`
  - `Badge` / status pill (pending, completed, overdue, swapped, canceled…) with accessible text, not color-only
  - `Avatar` (initials fallback, uses `expo-image` for remote Google avatar)
  - `SegmentedControl` (e.g., week/month selector)
  - `EmptyState`, `ErrorState` (message + retry action), `LoadingState` / spinner
  - `FormError` / `Banner` for inline messages
  - `ConfirmDialog` helper (Alert-based or modal) for destructive confirmations
- [x] Use `Pressable`, `@expo/vector-icons` (one family), `expo-image`; respect safe areas and font scaling; touch targets ≥ 44 dp; visible pressed/focus states.
- [x] Ensure Jest runs and add unit tests for `formatMessage` and the error-message mapper fallback.
- [x] No feature logic, navigation changes, or Supabase calls in this task.

## Acceptance criteria

- `npm run typecheck`, `npm run lint`, `npm test` pass.
- A temporary showcase (not committed) or existing placeholder renders the primitives without layout issues on a phone-sized screen.
- Grep check: no raw hex colors outside `theme.ts` and no user-facing Spanish literals outside `src/i18n/es.ts` (except the placeholder title if needed, moved to copy immediately).
- Every backend error code has a Spanish message entry.

## Notes

- Keep the primitive API small; extend only when a feature needs it.
- The copy file is the single source for app text. Notification text sent from the Edge Function lives server-side (task 08) with equivalent wording.
- React Compiler is enabled: avoid patterns that break it (follow `vercel-react-native-skills` guidance).
