# 01 — Project bootstrap and tooling

- **Phase:** 0 — Foundation
- **Depends on:** none
- **Spec:** §3.1, §3.2, §3.5, §9; `AGENTS.md`
- **User action required:** no

## Goal

Turn the repository (currently only docs, env and Firebase config) into a clean, runnable Expo + TypeScript project with the fixed app identifiers and developer tooling, without implementing product features yet.

## Scope

- [ ] Initialize Git in the project root (if not already) and make sure `.gitignore` ignores `node_modules/`, `.expo/`, `dist/`, `.env`, `.env.*` (except `.env.example`), `*.jks`, `*.p8`, `*.p12`, `*.key`, `*.pem`, `*adminsdk*.json`, `google-services.json`, secrets folders, and generated native folders (`/android`, `/ios`). `google-services.json` is never tracked and is supplied out-of-band to EAS builds.
- [ ] Scaffold the app at the repository root (or copy the scaffold from a temporary directory so existing files are preserved) using the **latest stable Expo SDK** with **Expo Router** and **TypeScript (strict)**; keep the `src/` layout from `AGENTS.md` and the `@/*` → `src/*` path alias.
- [ ] Clean the template's demo screens/assets that are not needed; keep the icon/splash assets until task 24 replaces them.
- [ ] Configure `app.json`: name `Sin Excusas`, slug `sin-excusas`, scheme `sinexcusas`, `userInterfaceStyle: light`, portrait orientation, Android package `com.sinexcusas.app`, versionCode `1`, `android.googleServicesFile: ./google-services.json`, plugins `expo-router`, `expo-secure-store`, `expo-notifications` (icon + color), `expo-build-properties` with `minSdkVersion: 26`, typed routes enabled. Remove iOS/web-specific configuration that is not needed for Android.
- [ ] Install and pin dependencies with `npx expo install` / `npm install`:
  - `expo-dev-client`, `expo-secure-store`, `expo-notifications`, `expo-build-properties`, `expo-device`, `expo-constants`, `expo-linking`, `expo-web-browser`, `expo-image`, `expo-splash-screen`, `expo-status-bar`, `expo-system-ui`
  - `@react-native-async-storage/async-storage`, `@supabase/supabase-js`, `@tanstack/react-query`, `date-fns`, `date-fns-tz`, `react-native-url-polyfill`, `aes-js`, `react-native-get-random-values`, `@expo/vector-icons` (or the icon set that ships with Expo)
  - Dev: `jest`, `jest-expo`, `@types/jest`, ESLint config from `npx expo lint` (or `eslint-config-expo`), Prettier (optional but recommended)
- [ ] Add npm scripts: `start` (`expo start --dev-client`), `android`, `typecheck` (`tsc --noEmit`), `lint`, `test`.
- [ ] Create `eas.json` with `cli.appVersionSource: "local"` and build profiles:
  - `development`: `developmentClient: true`, `distribution: "internal"`, `android.buildType: "apk"`, `environment: "development"`
  - `preview`: `distribution: "internal"`, `android.buildType: "apk"`, `environment: "preview"`
  - `production`: `android.buildType: "apk"`, `environment: "production"`
- [ ] Create `supabase/` placeholder structure (`migrations/`, `functions/`), `src/app/_layout.tsx` + a minimal placeholder route, `src/i18n/es.ts`, `src/constants/theme.ts` placeholders (filled in task 11), and `src/lib/` folder.
- [ ] Configure Jest (`jest-expo` preset, `@/` module mapping) and make sure a trivial test runs.
- [ ] Replace the template README with a short project README (setup, env vars, scripts, build commands, pointer to `docs/`), in English.
- [ ] Confirm `.env` (already present with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`) loads automatically through Expo (`npx expo config` or a log check) and `.env.example` documents both keys without values.
- [ ] Add `.vscode` settings only if useful (format on save, TypeScript SDK); do not add machine-specific paths.

## Acceptance criteria

- `npm run typecheck`, `npm run lint` and `npm test` succeed.
- `npx expo config --type public` shows the correct name, slug, scheme, Android package and plugins.
- The project has no product features yet; `src/app` contains only the minimal entry route.
- No secrets are tracked by Git (`git status` does not list `.env` or the FCM service account key).

## Notes

- Do not use Expo Go: push notifications and the OAuth redirect flow require a development build (task 02).
- Signing in with Google uses the Web OAuth client + custom scheme (no native Google Sign-In SDK, no SHA-1 certificates).
- If the template pulls `react-dom`/`react-native-web` peers, pin versions compatible with the installed React version so `npm install` resolves cleanly.
