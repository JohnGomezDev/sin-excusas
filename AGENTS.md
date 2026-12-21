# AGENTS.md — Sin Excusas

Guidance for AI coding agents and developers working on this repository.

## Project at a glance

**Sin Excusas** is an Android app to assign and track household chores ("quehaceres") among the members of a home. A single **admin** (who is also a member) manages tasks and assignments, members complete their tasks on the assigned day, and members can trade task occurrences with each other. Push notifications remind members of their pending tasks and notify swap requests.

The product is used by one household of 6–7 people in **Bogotá, Colombia** (`America/Bogota`, UTC-5, no DST).

- **Source of truth for behavior:** [`docs/SPEC.md`](./docs/SPEC.md) (product spec, in Spanish). Read it before implementing anything. If a requirement is ambiguous or a change would alter a business rule, stop and ask the user instead of guessing.
- **Out of scope (v1):** see section 10 of the spec. Do not implement it (no iOS, no web, no offline mode, no dark theme, no other languages, no Play Store, no role transfer, etc.).
- **Account setup / manual provisioning:** [`docs/SETUP_CUENTAS.md`](./docs/SETUP_CUENTAS.md) (in Spanish).
- **Spec supporting material:** `docs/baseline/`.

## Tech stack

| Layer | Technology |
|---|---|
| App | React Native + **Expo** (managed workflow, latest stable SDK), **TypeScript** (strict), **Expo Router** (file-based routes, typed routes, React Compiler) |
| Backend | **Supabase**: Postgres, Auth (Google OAuth only), Row Level Security, RPC functions (`security definer`), Edge Functions (Deno/TypeScript), `pg_cron` + `pg_net`, Realtime |
| Push | `expo-notifications` + Expo Push Service → Firebase Cloud Messaging (Firebase project used **only** for FCM credentials) |
| Build & distribution | **EAS Build**: development builds for testing, production **APK** distributed directly (no Play Store) |
| Data fetching | `@supabase/supabase-js` + TanStack Query; Supabase Realtime for live household updates |
| Dates | `date-fns` + `date-fns-tz`; all business dates are evaluated in `America/Bogota` |
| Session storage | `expo-secure-store` (session encrypted with a SecureStore-held key; ciphertext in AsyncStorage) |
| Tests | Jest (`jest-expo`) for unit tests; SQL/RLS/RPC tests against a Supabase dev project; manual E2E checklist |

Exact dependency versions are pinned in `package.json` / `package-lock.json` once the app is scaffolded. **Do not add a dependency without checking it is needed and compatible with the current Expo SDK** (`npx expo install` for Expo/RN packages).

### Fixed identifiers

| Item | Value |
|---|---|
| App name | `Sin Excusas` |
| Android package | `com.sinexcusas.app` |
| Deep-link scheme | `sinexcusas` |
| Min Android | Android 8.0 (API 26) |
| UI language | Spanish (Colombia) only |
| Theme | Light only |

## Repository layout

This is the target structure. Create folders only as they are needed; keep it small and simple.

```text
.
├── AGENTS.md
├── app.json / eas.json / package.json / tsconfig.json   # filled in when scaffolding
├── .env / .env.example                # public Supabase config (see Environment)
├── google-services.json               # FCM config (NOT tracked; supplied locally/out-of-band, ignored)
├── assets/                            # icons, splash, images
├── docs/
│   ├── SPEC.md                        # product spec (Spanish) — source of truth
│   ├── SETUP_CUENTAS.md               # manual account setup (Spanish)
│   └── baseline/
├── .agents/skills/                    # installed agent skills (vendored; do not edit)
├── skills-lock.json
├── supabase/
│   ├── config.toml
│   ├── migrations/                    # versioned SQL migrations (schema, RLS, RPCs, grants)
│   └── functions/
│       └── send-push/                 # Edge Function: reminders + swap push notifications
├── src/
│   ├── app/                           # Expo Router routes ONLY (thin screens)
│   │   ├── _layout.tsx
│   │   ├── (auth)/                    # login
│   │   ├── (onboarding)/              # create household / join with code
│   │   └── (app)/                     # authenticated with household (tabs, modals, details)
│   ├── components/                    # reusable presentational components (ui/)
│   ├── features/                      # feature modules (see below)
│   ├── hooks/                         # generic reusable hooks
│   ├── lib/                           # framework-agnostic helpers (supabase client, dates, errors)
│   ├── providers/                     # auth, query client, notification providers
│   ├── constants/                     # theme tokens, query keys, app config
│   ├── i18n/                          # Spanish UI copy (single locale)
│   ├── types/                         # shared types/interfaces grouped by domain (*.types.ts) + generated database.ts
│   └── utils/                         # shared formatting/transformation helpers (*.utils.ts)
├── scripts/                           # helper scripts
└── tests/                             # cross-cutting tests (unit tests may also sit next to code)
```

### Feature modules (`src/features/`)

One folder per feature: `auth`, `household`, `members`, `tasks`, `assignments`, `calendar`, `occurrences`, `swaps`, `notifications`, `history`, `settings`.

Inside each feature:

- `api.ts` — Supabase queries and RPC calls (the only place that talks to Supabase for this feature).
- `types/` — feature-specific types/interfaces in independent `*.types.ts` files grouped by domain (e.g. `swap.types.ts`). Never leave exported type/interface declarations inline in `api.ts`, hooks, components or utils.
- `hooks/` or `hooks.ts` — TanStack Query hooks (`use-*.ts`).
- `components/` — feature-specific UI.
- `utils/` — formatting, parsing, copy-building and similar presentation helpers in independent `*.utils.ts` files (e.g. `date.utils.ts`, `swap-copy.utils.ts`).
- `lib/` — pure business helpers (easy to unit test), not formatting helpers.

**Screens in `src/app/` stay thin:** they resolve route params and render a screen component from `src/features/<feature>/components/`. Cross-feature imports go through the feature's public hooks/components, not deep internals.

The same conventions apply to Edge Functions: `supabase/functions/<name>/types/*.types.ts`, `supabase/functions/<name>/utils/*.utils.ts`.

### Planned routes (indicative)

- `(auth)/login`
- `(onboarding)/create-household`, `(onboarding)/join-household`
- `(app)/(tabs)/today`, `(app)/(tabs)/calendar`, `(app)/(tabs)/swaps`, `(app)/(tabs)/admin` (admin only), `(app)/(tabs)/settings` (or profile)
- Detail/form routes such as `(app)/tasks/[id]`, `(app)/occurrences/[id]/swap`, `(app)/swaps/[id]`, `(app)/members`, `(app)/history`.

Exact route names are decided during implementation; keep URLs in English, kebab-case, and use route groups `( )` for layout grouping.

## Language policy

| What | Language |
|---|---|
| User-facing UI copy, button labels, screen titles, push notification text, error/empty states shown to users, dates | **Spanish (Colombia)** |
| Code, identifiers, file and folder names, DB objects, comments, tests, commit messages, technical docs (including this file), agent-facing notes | **English** |
| Prompt/response language with the user | Spanish |
| `docs/SPEC.md`, `docs/SETUP_CUENTAS.md` | Spanish (existing product/setup docs; keep them in Spanish) |

- **No hardcoded user-facing strings scattered in components.** Put every UI string in `src/i18n/es.ts` (nested objects by feature, e.g. `es.today.emptyTitle`, `es.swaps.accepted`), and use parameters for interpolation (`{name}`, `{date}`). UI copy may be adjusted for natural Colombian Spanish, but must preserve the meaning of the spec (e.g., "Hogar", "Integrante", "Intercambio", "Tarea", "Hoy", "Calendario").
- Code comments are rare and in English; explain *why*, not *what*.

## Naming conventions

Use **American English** (e.g., `color`, `behavior`, `canceled`) and the domain vocabulary below.

### Domain vocabulary (Spanish UI → English code)

| Spanish (UI / spec) | English (code / DB) |
|---|---|
| Hogar | `household` |
| Administrador | `admin` (role) |
| Integrante | `member` |
| Tarea | `task` |
| Asignación (regla) | `assignment` (recurring or one-off) |
| Ocurrencia | `occurrence` |
| Responsable | `assignee` |
| Intercambio / trueque | `swap` |
| Solicitud de intercambio | `swap request` (`swap_requests`) |
| Completar / desmarcar | `complete` / `uncomplete` |
| Código de invitación | `invite code` (`invite_code`) |
| Recordatorio | `reminder` |
| Ventana de generación | `generation window` |
| Fecha de negocio (hoy en Bogotá) | `business date` |
| Historial / cumplimiento | `history` / `compliance` |
| Vencida | `overdue` (derived state; never stored) |

Never translate domain terms inconsistently: do not mix `task`/`chore`, `swap`/`exchange`, `household`/`home` in identifiers.

### TypeScript / React

| Kind | Convention | Example |
|---|---|---|
| Files and folders | `kebab-case` (lowercase, dashes) | `task-card.tsx`, `use-occurrences.ts`, `swap-status-badge.tsx` |
| Route files | `kebab-case` following Expo Router rules | `src/app/(app)/swaps/[id].tsx`, `_layout.tsx`, `+not-found.tsx` |
| Components | `PascalCase` export; **named exports only** (except route files, which Expo Router requires as default exports) | `export function TaskCard()` in `task-card.tsx` |
| Hooks | `use` prefix, camelCase; file `use-<name>.ts` | `useTasks`, `use-complete-occurrence.ts` |
| Functions / variables | `camelCase`, verb-first for functions | `completeOccurrence`, `formatBusinessDate` |
| Booleans | `is` / `has` / `can` / `should` prefix | `isPending`, `canComplete`, `hasPendingSwap` |
| Types, interfaces, enums | `PascalCase`; no `I` prefix; prefer `type`; string unions over enums | `SwapStatus`, `type SwapStatus = 'pending' \| 'accepted' \| ...` |
| Type files | independent `*.types.ts` files grouped by domain inside `types/` | `src/types/swap.types.ts`, `src/features/swaps/types/swap.types.ts` |
| Utility files | independent `*.utils.ts` files inside `utils/` | `src/utils/date.utils.ts`, `src/features/swaps/utils/swap-copy.utils.ts` |
| Constants | `UPPER_SNAKE_CASE` for true constants; `camelCase` for derived/exported objects | `SWAP_STATUS`, `colors`, `queryKeys` |
| Event handlers | `handleX` inside components; `onX` for props | `handleSubmit`, `onPress` |
| Query keys | Centralized in `src/constants/query-keys.ts` | `queryKeys.swaps.list(householdId)` |
| Tests | co-located or in `tests/`; `*.test.ts(x)`; English `describe`/`it` | `dates.test.ts` |
| SQL files | Supabase CLI timestamped migrations, snake_case description | `20261220120000_create_households.sql` |

- Props: define `type XxxProps = { ... }` in the component file only when purely local, or in the feature's `types/` (or `src/types/`) when shared. No `React.FC`.
- No `any`; use `unknown` + narrowing. Keep `strict` TypeScript clean.
- Avoid barrel files (`index.ts`) unless a feature folder truly needs a public API; import from concrete files otherwise.
- One component per file (small private subcomponents in the same file are fine). Keep components focused; extract logic to hooks/helpers.
- Use path alias `@/*` → `src/*`.

### Types and utilities structure

- **Types and interfaces live in dedicated files, grouped by domain.** Shared types go in `src/types/*.types.ts`; feature-specific types go in `src/features/<feature>/types/*.types.ts`; Edge Function types go in `supabase/functions/<name>/types/*.types.ts`. Put related types in the same file (e.g. `swap.types.ts` for swap request, status and payload types), import them with `import type`, and do not declare interfaces or shared type aliases inline in components, hooks, `api.ts`, constants or utility files.
- **Formatting and transformation helpers live in `.utils.ts` files inside a `utils/` folder.** Shared helpers go in `src/utils/`, feature helpers in `src/features/<feature>/utils/`, and Edge Function helpers in `supabase/functions/<name>/utils/`. One concern per file with a kebab-case name ending in `.utils.ts` (e.g. `date.utils.ts`, `reminder.utils.ts`, `swap.utils.ts`). Do not put formatting, parsing, string/copy building or similar helpers inside components, hooks, `api.ts` or type files.
- **`lib/` vs `utils/`:** business rules and calculations (business-date math, occurrence generation, swap validation, conflict detection) belong in `lib/` and are unit tested; `utils/` holds presentation/formatting/transformation helpers, which may call `lib/` helpers.
- **Generated types stay in `src/types/database.ts`** and are never edited manually; domain aliases and shared application types derive from them in separate `*.types.ts` files.

### Database (Postgres / Supabase)

- **All database identifiers are in English** (`snake_case`), never in Spanish: table names, column names, foreign keys, constraints, indexes, functions/RPCs, parameters, triggers, policies, enum/status values and migration descriptions. Spanish exists only in UI copy and in the value of user-entered data (e.g., a task named "Cena" or a household named "Casa"). Example: `households`, `occurrence_date`, `assignee_id`, `propose_swap`, `status = 'pending'` — not `hogar`, `fecha_ocurrencia`, `proponer_intercambio`.
- Tables: **plural `snake_case`** — `profiles`, `households`, `household_members`, `tasks`, `assignments`, `occurrences`, `swap_requests`, `push_tokens`, `notification_log`.
- Columns: `snake_case`; foreign keys `<singular_table>_id` (`household_id`, `task_id`, `assignee_id`, `requested_by`, `target_user_id`).
- Timestamps: `timestamptz` with `_at` suffix (`created_at`, `completed_at`, `responded_at`), default `now()`. Business dates: `date` columns (never timestamps) and always interpreted in `America/Bogota`.
- Booleans: `is_*` / `has_*`. Status: `text` with `check` constraint (or Postgres enum), values in English `snake_case` (`pending`, `completed`, `accepted`, `rejected`, `canceled`, `expired`).
- Functions/RPCs: `snake_case`, verb-first (`create_household`, `join_household`, `complete_occurrence`, `propose_swap`, `respond_to_swap`, `expel_member`). Client calls them via `supabase.rpc('...')`.
- Indexes: `idx_<table>_<columns>`. Constraints: `uq_<table>_<columns>` / `ck_<table>_<rule>`.
- Every table has RLS enabled, explicit `grant`s (never to `anon`), and policies. Schema changes go through **migrations in `supabase/migrations/`**, never ad-hoc dashboard edits.

## Architecture rules

1. **Server is the source of truth.** Every critical business rule (no duplicate task/person/day, completion only by the assignee on the business day, atomic swap acceptance with revalidation, membership/role checks, expulsion rules) is enforced in Postgres via unique constraints, RLS policies and `security definer` RPCs. Client-side validation only improves UX.
2. **All writes that change rules use RPCs.** The client may use direct `select` queries (filtered by RLS) and Realtime subscriptions. Inserts/updates/deletes of domain data go through RPCs, not ad-hoc table writes, unless a simple owner-scoped update is explicitly safe (e.g., own push token).
3. **Time and dates:** never use the device timezone or raw `new Date()` date parts for business logic. Use business-date helpers in `src/lib/dates.ts` built on `date-fns-tz` with the household timezone (`America/Bogota`). "Today" is the business date in Bogotá. Put date display formatting functions in `utils/` (e.g. `src/utils/date.utils.ts`) using the `es-CO` locale, not inside components or business helpers.
4. **Auth:** Google Sign-In only, via Supabase OAuth using `expo-web-browser` + `signInWithOAuth` (`skipBrowserRedirect`) + PKCE code exchange with redirect `sinexcusas://auth-callback`. Native Google Sign-In SDK/SHA-1 setup is not part of the chosen flow. Session provider must handle loading, signed-out, signed-in-without-household, and signed-in-with-household states.
5. **Push notifications:** tokens are registered per device/user in Supabase. The `send-push` Edge Function is the only sender (via Expo Push API) and is invoked by `pg_cron` hourly for reminders plus database webhooks/RPC-triggered calls for swap events. Never put server secrets in the app.
6. **Household isolation:** RLS guarantees a user can only read data from their own household. Swap request details are visible only to the two parties.
7. **Expo Go is not supported** for this project: remote push notifications and the chosen auth flow require a **development build**. Do not tell the user to test with Expo Go.
8. **Keep it simple.** This is a small app for one household. Prefer plain components, standard React Native primitives, and straightforward SQL over heavy abstractions.

## UI guidelines

- Light theme only, Spanish only, portrait phone. Visual language: clean Material 3-inspired design.
- Design tokens live in `src/constants/theme.ts` (colors, spacing, radii, typography, shadows). **No raw hex colors or magic spacing values in components.**
- Use `Pressable` (not `TouchableOpacity`), `expo-image` for images, `react-native-safe-area-context` for insets, `FlatList`/`FlashList` for lists. Follow the performance rules in the `vercel-react-native-skills` skill.
- Every screen handles **loading, empty, error and success** states; destructive actions (delete task, expel member, regenerate code, cancel swap) require confirmation; buttons show pending state while a request is in flight and prevent double submission.
- Touch targets ≥ 44×44 dp; support system font scaling where practical; add `accessibilityLabel`/`accessibilityRole` to icon-only controls.
- Use native-feeling feedback (toasts/inline errors in Spanish) instead of `Alert` for routine errors; `Alert` is fine for destructive confirmations.
- Use icons from `@expo/vector-icons` (or the already-installed icon set) consistently; do not mix icon families.

## State and data fetching

- **Server state:** TanStack Query. Queries call `src/features/<feature>/api.ts`; mutations call RPCs and invalidate the relevant query keys. Use Supabase Realtime to invalidate queries for the current household when data changes.
- **Session state:** small auth provider (`src/providers/auth-provider.tsx`) backed by `supabase.auth`. Do not duplicate server data into global client state.
- **Forms:** controlled local state with a pure validation function; show server error messages mapped from error codes to Spanish copy. Never rely on client validation alone.
- **Errors:** RPCs raise exceptions with stable, machine-readable messages/codes (English) or return typed results; the app maps them to Spanish strings in `src/i18n/es.ts`. Avoid showing raw Supabase/Postgres errors to users.

## Environment and secrets

| Variable / file | Purpose | In Git? |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project URL (`https://<ref>.supabase.co`, no `/rest/v1/`) | `.env` ignored; also configured as EAS env var |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable key (starts with `sb_publishable_`) | `.env` ignored; also configured as EAS env var |
| `google-services.json` | Firebase Android app config for FCM; kept locally and supplied out-of-band to EAS builds (never committed) | **No** (git-ignored) |
| FCM V1 service account key (`~/Documentos/Secrets/sin-excusas-...firebase-adminsdk-....json`) | Uploaded to EAS credentials only | **Never** |
| Google OAuth client secret | Stored only in Supabase dashboard | **Never** |
| Supabase secret / `service_role` key | Only inside Edge Functions / server tooling as needed | **Never** in the app |

- The app only ever uses the publishable key, protected by RLS. If code needs the `service_role` key in the client, the design is wrong — stop.
- Never print, echo, or commit secret values. `.env`, `google-services.json` and `*adminsdk*.json` are git-ignored. `google-services.json` is kept locally at the repository root for builds and must be supplied out-of-band to EAS (never committed).
- Transactions are atomic in RPCs; do not split a business operation into multiple client calls.

## Testing and quality

- **Definition of done:** `npm run typecheck`, `npm run lint` and `npm test` pass; new business logic has unit tests; user-facing flows were exercised in a development build; loading/empty/error states exist; copy is in Spanish via `src/i18n/es.ts`; no secrets or debug logs.
- **Unit tests (Jest):** pure helpers — date/business-day logic in `America/Bogota`, generation of occurrences, conflict detection, swap validation, reminder payload building, error mapping.
- **Database tests:** RLS isolation per role, unique constraints, RPC behavior (swap acceptance revalidation and atomicity, completion day check, expulsion rules, duplicate prevention).
- **Manual E2E (Android device, development build):** see section 8 of `docs/SPEC.md` for the required checklist and edge cases (midnight boundary in Bogotá, reminder hour changes, concurrent swap invalidation, duplicates, expulsion, notification permission granted/denied, offline/error handling).
- **Commands** (available once the project is scaffolded): `npm run typecheck`, `npm run lint`, `npm test`, `npm start` (Metro for dev build), `npx eas-cli build -p android --profile development`.

### Builds

- Cloud builds with EAS. Profiles: `development` (dev client, internal APK), `preview` (internal APK), `production` (APK for direct distribution).
- APK distribution only; no Google Play submission.
- Changes to native config (`app.json` plugins, permissions, `googleServicesFile`, minSdk) require a new development build.

## Agent skills

Installed skills live in `.agents/skills/` and are pinned in `skills-lock.json`. Do not edit their contents.

| Skill | When to use |
|---|---|
| `vercel-react-native-skills` | Before writing React Native components, lists, animations, navigation or state logic; apply its performance and UI rules. |
| `mobile-android-design` | When designing Android UI. Use its Material Design 3 principles adapted to React Native; do **not** introduce Jetpack Compose/Kotlin. |
| `expo-dev-client` | When creating/using development builds, running EAS builds, or troubleshooting dev-client workflows. |

Also use the Context7 documentation tools before writing code that depends on a library API (Supabase, Expo, React Navigation, TanStack Query, etc.); training data may be outdated. Installed skills are managed manually by the user.

## Working agreements for agents

1. Read `docs/SPEC.md` (at least the relevant sections) before implementing or changing behavior. **The spec wins over convenience.**
2. If something is ambiguous, contradicts the spec, or requires a business-rule decision, ask the user before proceeding. Do not silently change `docs/SPEC.md`; propose the change first.
3. Keep changes small and scoped to the request. Do not add features from section 10 (out of scope) or speculative abstractions.
4. Prefer editing existing files; do not revert or overwrite unrelated user changes. Never run destructive git commands without explicit approval.
5. Talk to the user in Spanish, in clear non-jargon terms when explaining mobile-specific concepts (the user has a web development background but is new to mobile).
6. Never commit or echo secrets; never bypass RLS or security rules to make something work.
7. When you finish a task, report what changed, how it was verified, and anything still pending — honestly, including tests not run.
