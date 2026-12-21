# 13 — Authentication: provider, Google OAuth flow, login screen and route guards

- **Phase:** 2 — App foundations
- **Depends on:** 11, 12
- **Spec:** §7.1, §2.2.1, §9; `AGENTS.md` (Architecture rule 4)
- **User action required:** only for verification on the phone with a Google account listed as a test user in the OAuth consent screen

## Goal

Implement Google-only sign-in end to end on the development build: AuthProvider, OAuth PKCE flow with `expo-web-browser`, a Spanish login screen, protected routing and sign-out. The app must persist the session and correctly handle the signed-out and signed-in states.

## Scope

- [ ] `src/providers/auth-provider.tsx`:
  - State machine: `status: 'loading' | 'unauthenticated' | 'authenticated'`, `session`, `user`; expose `signInWithGoogle()` and `signOut()`.
  - On mount: `supabase.auth.getSession()`, then `onAuthStateChange` subscription to keep state in sync (handle token refresh events).
  - `signInWithGoogle()`:
    - Build redirect URL: `Linking.createURL('auth-callback')` → `sinexcusas://auth-callback`.
    - `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true } })`.
    - Open with `WebBrowser.openAuthSessionAsync(url, redirectTo)`; call `WebBrowser.maybeCompleteAuthSession()` at module level if needed for the installed SDK.
    - If result type is `success`: parse the returned URL; if it carries `error`/`error_description`, map to Spanish error; if `code` (PKCE), call `supabase.auth.exchangeCodeForSession(code)`; (fallback) handle implicit tokens (`access_token` + `refresh_token` in the fragment) via `setSession` only if present.
    - If the user dismisses/cancels (`cancel`/`dismiss`): reset loading state, no error toast.
    - Guard against double taps; ignore stale results after unmount.
    - Map common failures (test user not allowed, redirect mismatch, network) to helpful Spanish messages; never log tokens.
  - `signOut()`: call `supabase.auth.signOut()`; hook for unregistering the push token will be added in task 22 (leave an extension point).
  - Consider warming up the browser (`WebBrowser.warmUpAsync`) on focus as per SDK guidance (optional).
- [ ] Routing in `src/app/_layout.tsx`:
  - Wrap the app in `QueryClientProvider` and `AuthProvider`; keep the splash screen visible until auth initialization finishes (use `SplashScreen.preventAutoHideAsync` / `hideAsync` or `SplashScreenController` pattern), then hide it.
  - Use Expo Router `Stack.Protected` guards: signed-out users see `(auth)/login`; signed-in users are routed to the (temporary) household entry point. Task 14 adds the onboarding group and the full guard for "signed in without household". Do not use redirect loops in effects.
  - `+not-found.tsx` route with Spanish copy and a way back.
- [ ] `src/app/(auth)/login.tsx` + screen component in `src/features/auth/components/`:
  - Clean light design: app name "Sin Excusas", short Spanish tagline about organizing household tasks, Google sign-in button ("Continuar con Google") with the Google mark, loading state while opening/completing OAuth, inline error banner when sign-in fails, optional small note that only Google accounts are supported.
  - Accessible labels/roles; safe area; works on small screens.
  - All strings from `src/i18n/es.ts`.
- [ ] Temporary signed-in placeholder screen (replaced in task 14) that shows the user's name/email and a working "Cerrar sesión" action, confirming the full session lifecycle.
- [ ] Unit tests for any pure helpers introduced (e.g., callback URL parsing / error extraction).

## Acceptance criteria

- On a development build on a physical phone, tapping "Continuar con Google" opens the Google account chooser, returns to the app via `sinexcusas://auth-callback`, and lands on the signed-in screen showing the correct Google profile.
- Canceling the Google flow returns to the login screen without an error; a user not added as a test user (while the OAuth app is in Testing) sees a clear Spanish error.
- Closing and reopening the app keeps the session; after signing out, reopening shows the login screen and no household data is accessible.
- `npm run typecheck`, `npm run lint`, `npm test` pass.
- No tokens or personal data are logged.

## Notes

- No native Google Sign-In SDK, no SHA-1 setup: the Web OAuth client + Supabase callback + custom scheme redirect is the chosen flow.
- The Supabase Redirect URLs allowlist must contain `sinexcusas://auth-callback` (verified in account setup).
- If the callback does not return to the app, check scheme config in `app.json`, that the development build was rebuilt after config changes, and the Supabase redirect allowlist.
