# 24 — Branding, visual polish and accessibility pass

- **Phase:** 3 — Features
- **Depends on:** 16–23
- **Spec:** §9, §2.1, §3.5
- **User action required:** no for asset creation; user feedback on the branding is welcome; rebuilding the development/production app is required because native assets change

## Goal

Replace the default Expo branding with the Sin Excusas identity, remove all placeholders, and do a full UX/accessibility polish pass so the app feels finished, consistent and usable by every household member.

## Scope

### Branding assets

- [x] Create original Sin Excusas app assets (no Expo branding):
  - App icon 1024×1024 PNG (light, friendly household/checkmark motif, recognizable at small sizes).
  - Android adaptive icon: foreground (1024×1024 with safe zone), background color/image, and monochrome variant (for themed icons).
  - Splash screen image on a light background matching the theme.
  - Notification small icon 96×96 all-white transparent PNG for the `expo-notifications` plugin; update the plugin `icon` and `color` in `app.json`.
  - Remove unused template assets and references.
- [x] Update `app.json` (`icon`, `android.adaptiveIcon`, splash plugin config, notification plugin) to use the final assets; colors must match `src/constants/theme.ts`.
- [x] Rebuild the development build (and later the production APK in task 26) so the native icons/splash/notification icon take effect; verify the launcher icon, splash and notification tray icon on the phone.

### UX / copy polish

- [x] Walk through every flow end to end and verify: no "Próximamente" placeholders remain; every button/link works or is removed; no dead ends; back navigation behaves correctly on Android (including hardware/gesture back).
- [x] Consistency pass: spacing, typography and colors come only from theme tokens; buttons use the same variants; cards/headers/badges are uniform; screen titles in Spanish; date/number formats `es-CO`.
- [x] Review all Spanish copy for natural Colombian Spanish, consistent vocabulary and no leftovers in English (including error fallbacks, empty states, push notification tap flows, dialogs).
- [x] States pass: every async screen has loading, empty, error-with-retry and success states; destructive actions confirm; pending buttons disable and show progress; network errors show helpful Spanish messages.
- [x] Small-screen and large-font check: test at a small phone width (≈360 dp) and with increased system font size; no clipped text or overlapping controls; scrollable forms with keyboard open.
- [x] Accessibility: icon-only buttons have `accessibilityLabel`; Pressables have `accessibilityRole`; status is not conveyed by color alone; touch targets ≥ 44 dp; sensible focus order in forms; contrast checked for text/icons.
- [x] Code hygiene: remove console logs/debug code/unused dependencies/assets/temporary files; ensure no secrets or `.env` values are hardcoded; README updated (setup, scripts, architecture summary, build/release steps).

## Acceptance criteria

- The app installed from a fresh development build shows the Sin Excusas icon, splash and notification icon; nothing Expo-branded remains in the UI or assets.
- A full manual walkthrough of every screen as admin and as member shows no placeholders, no broken buttons, no untranslated strings, and consistent visual style.
- Each screen handles loading/empty/error; accessibility labels exist for icon-only controls; layout holds on a small screen with enlarged font.
- `npm run typecheck`, `npm run lint` and `npm test` pass; dependency tree has no unused template packages.

## Notes

- Keep the design simple and light-theme only (dark mode is out of scope in v1).
- Native asset/config changes require a new development build; coordinate with the user for installing it on the phone.
