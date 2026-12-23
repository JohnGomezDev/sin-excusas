# 03 — Supabase foundation: profiles, households, members and onboarding

- **Phase:** 1 — Backend
- **Depends on:** 01
- **Spec:** §6.1, §7.1, §7.2, §5, §6.1.4
- **User action required:** no (dev Supabase project already exists; agent may ask the user to run `npx supabase login` if linking the CLI interactively)

## Goal

Establish the migration workflow and the identity/household core of the backend: user profiles synced from Supabase Auth, households, memberships, invite codes and the RPCs needed to create a household or join one with a code. Everything protected by RLS, with explicit grants (never to `anon`).

## Scope

- [x] Link the repository to the **development** Supabase project (`supabase link --project-ref <ref>` or `npx supabase ...`), keep `supabase/config.toml`, and adopt timestamped SQL migrations in `supabase/migrations/`. No schema changes through the dashboard.
- [x] Tables (snake_case, plural):
  - `profiles`: `id` (FK to `auth.users`, PK), `full_name`, `email`, `avatar_url`, `created_at`, `updated_at`.
  - `households`: `id`, `name`, `invite_code` (unique, 8 chars random, e.g. unambiguous uppercase alphanumeric), `timezone` (`text`, default `'America/Bogota'`), `reminder_hour` (`smallint`, default `12`, check 0–23), `created_by`, `created_at`, `updated_at`.
  - `household_members`: `id` or composite key, `household_id`, `user_id` (**unique** → one household per user at a time), `role` (`admin` | `member`), `joined_at`. Partial unique index ensuring **at most one `admin` per household**.
- [x] Trigger/function that creates or updates `profiles` from `auth.users` on sign-up and on Google profile changes (name, email, avatar). Ensure the trigger function is `security definer` with a safe `search_path`.
- [x] Helper functions used by RLS and RPCs (stable, `security definer`, safe `search_path`, not executable by `anon`): current user's household id, current user's role in a household, `is_household_admin(household_id)`, `is_household_member(household_id)`. Avoid recursive RLS evaluation (policies on `household_members` must not query `household_members` through RLS in a way that recurses).
- [x] Invite code generation: cryptographically random 8-character code (unambiguous alphabet), uniqueness enforced in DB, regenerated on demand. Collisions retried in the function.
- [x] RPCs (all validate `auth.uid()`, use clear English error messages/codes, return useful typed rows):
  - `create_household(p_name text)` → creates household, inserts caller as `admin` member, returns household. Reject if caller already belongs to a household.
  - `join_household(p_invite_code text)` → normalizes code (trim/uppercase), finds household, inserts caller as `member`; reject if code invalid or caller already belongs to a household. Must be atomic and safe against concurrent joins.
  - `regenerate_invite_code()` → admin only; replaces the household's code (old code becomes invalid immediately); returns the new code.
  - `get_my_household()` or equivalent read path returning household info + caller role (can also be done with a plain select under RLS; document the chosen approach).
  - `set_reminder_hour(p_hour smallint)` (admin only, 0–23) — may be implemented here or in task 07; if done here, keep the rule that it never triggers duplicate reminders (see task 08).
- [x] Enable RLS on all three tables and write policies:
  - `profiles`: users read/update their own profile; household members can read profiles of members of their household (choose a policy without recursion, e.g. via helper function).
  - `households`: members can select their own household; no direct client writes (RPCs only).
  - `household_members`: members can select members of their own household; writes only through RPCs.
- [x] Explicit `grant`s: `select` on readable tables to `authenticated`; `execute` on RPCs to `authenticated`; nothing to `anon`; `service_role` as needed for server functions. Revoke default public execute on internal helper functions.
- [x] `updated_at` maintenance trigger where relevant.
- [x] Add a few seed/test helpers only as SQL snippets in the backend test task (no production seed data).

## Acceptance criteria

- Migrations apply cleanly from scratch on an empty database (`supabase db reset` or push to the dev project).
- A signed-in test user can call `create_household`, then cannot create or join another household; a second user can join with the code and receives role `member`; an invalid code is rejected; the admin can regenerate the code and the previous code stops working.
- RLS prevents reading or writing any household/member/profile row outside the user's household.
- Verification queries for these flows are documented for reuse in task 09.

## Notes

- Auth: Google Sign-In via Supabase Auth is already configured; this task does not touch the OAuth client configuration.
- Domain vocabulary: `household`, `member`, `admin`, `invite code` (see `AGENTS.md`).
- Use `timestamptz` for timestamps; household timezone is stored as an IANA name even though v1 only uses `America/Bogota`.
- Think about `security definer` + `search_path = ''` (schema-qualified names) for all privileged functions.
