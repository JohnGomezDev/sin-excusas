# 12 — Data layer and auth infrastructure

- **Phase:** 2 — App foundations
- **Depends on:** 10, 11
- **Spec:** §3.2, §6, §7.1, §9; `AGENTS.md` (State and data fetching, Architecture rules)
- **User action required:** no

## Goal

Build the non-visual infrastructure every feature relies on: the Supabase client with secure session storage, timezone-aware date helpers, error mapping, the TanStack Query setup, and shared query keys — covered by unit tests.

## Scope

- [ ] **Supabase client** `src/lib/supabase.ts`:
  - `createClient<Database>(url, key, ...)` using `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`; throw a clear startup error if missing/malformed (e.g., URL ending in `/rest/v1/`).
  - Session storage adapter that encrypts the session with a random key held in `expo-secure-store` and stores ciphertext in AsyncStorage (`aes-js` + `react-native-get-random-values`, as in the Supabase SecureStore guidance), since sessions can exceed SecureStore's size limit.
  - Auth options: `autoRefreshToken: true`, `persistSession: true`, `detectSessionInUrl: false`.
  - `AppState` listener calling `startAutoRefresh`/`stopAutoRefresh` (registered once).
  - Import `react-native-url-polyfill/auto` if required by the installed SDK/version.
- [ ] **Date helpers** `src/lib/dates.ts`:
  - `HOUSEHOLD_TIMEZONE` default `'America/Bogota'`; functions `getBusinessDate(timeZone)` (returns `YYYY-MM-DD` "today" in that zone), `toDateOnly`, `parseDateOnly`, `formatLongDate`, `formatShortDate`, `formatWeekday`, `getWeekRange`, `getMonthRange`, `buildMonthGrid`, `buildWeekDays`, `isPastDate`, `isToday`. Use `date-fns` + `date-fns-tz`; UI formatting with `es-CO` locale and Spanish capitalization (e.g., "lunes, 21 de diciembre").
  - Never rely on device timezone for business logic.
- [ ] **Error mapping** `src/lib/errors.ts`: normalize Supabase/PostgREST/RPC errors (message codes, `details`, `hint`) into `{ code, message, details? }`; map to Spanish copy from `src/i18n/es.ts`; parse structured errors such as conflicting dates lists from task 04/06; fallback message for network/unknown errors.
- [ ] **Query infrastructure**:
  - `src/lib/query-client.ts` (TanStack Query defaults: sensible `staleTime`, retry, refetch on app focus/reconnect).
  - `src/providers/query-provider.tsx`.
  - `src/constants/query-keys.ts` with key factories for: auth/household context, members, tasks, assignments, occurrences (by range, by day, by id, mine, swap candidates), swap requests (inbox, sent, detail), compliance/history, push tokens.
- [ ] **Unit tests** (Jest):
  - Bogotá boundary cases: e.g., `2026-01-01T04:30:00Z` is still `2025-12-31` in Bogotá; `2026-01-01T05:00:00Z` is `2026-01-01`; DST-free assumptions for Bogotá; week/month range builders (weeks starting Monday, month grids including adjacent days).
  - Error mapper: known codes → Spanish messages; unknown → fallback; conflict dates parsing.
- [ ] No UI screens or feature hooks yet beyond infrastructure.

## Acceptance criteria

- `npm run typecheck`, `npm run lint`, `npm test` pass with the new tests.
- A quick integration check (can be temporary) confirms `supabase.auth.getSession()` works with the encrypted adapter in a development build and survives an app restart.
- Date helpers return identical results regardless of the device's configured timezone in tests.

## Notes

- Only `EXPO_PUBLIC_*` variables are available in the app bundle; never reference the service role key.
- Keep helpers pure and dependency-light so they are easy to test with fake timers.
- The generated `Database` type from task 10 is the single source for row and RPC typing (`supabase.rpc` and table queries are typed).
