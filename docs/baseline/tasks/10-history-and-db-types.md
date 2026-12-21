# 10 — History/compliance data access and generated TypeScript DB types

- **Phase:** 1 — Backend
- **Depends on:** 04, 05, 09
- **Spec:** §6.4.8, §6.7, §9
- **User action required:** no

## Goal

Provide the data needed for the history/compliance screen (completed vs. due per member and period) and generate the typed database definitions used by the app so all Supabase queries are type-safe.

## Scope

### History / compliance

- [ ] RPC (or view) such as `get_household_compliance(p_from date, p_to date)` callable by any household member:
  - Restricts to the caller's household (RLS/validation inside the function).
  - For each member (including those with zero due occurrences), returns `user_id`, `due_count` (occurrences with `occurrence_date` between `p_from` and `p_to` **and** `occurrence_date <= business date today`), `completed_count`, `missed_count` (= due − completed, i.e. overdue or still pending today), and `compliance_rate` (completed / due; define null/0 when due = 0).
  - Validates the date range (`p_from <= p_to`; reasonable bounds such as ≤ 366 days).
- [ ] Detail data comes from the existing occurrences table (members can already select household occurrences): task name, date, assignee, status, completed_at; the app derives overdue with the business date. Ensure indexes from task 04 cover date-range queries per household.
- [ ] Week/month ranges are computed in the app (task 23) in `America/Bogota`; the SQL function simply receives inclusive `date` bounds.
- [ ] Add SQL verification snippets for a known fixture (e.g., 3 occurrences due, 2 completed → 67 %) to task 09's suite; run it.

### TypeScript database types

- [ ] Add an npm script `db:types` that runs the Supabase CLI type generator against the dev project and writes `src/types/database.ts` (`supabase gen types typescript --project-id <ref> --schema public > src/types/database.ts` or `--linked`).
- [ ] Generate and commit `src/types/database.ts`.
- [ ] Add small domain aliases/utility types in `src/types/domain.ts` (e.g., `Tables<'occurrences'>`, `SwapStatus`, `MemberRole`) derived from the generated types, so feature code does not hand-write row shapes.
- [ ] Document in the README/AGENTS workflow: after every new migration that changes public schema, regenerate types.

## Acceptance criteria

- Calling the compliance RPC as a household member returns correct per-member metrics for both a completed and an overdue fixture; another household's data is never included; non-members cannot call it.
- `src/types/database.ts` compiles and includes every table, enum/union column, and RPC function signature added in tasks 03–08 (and the compliance RPC).
- `npm run db:types` regenerates the file without manual edits.

## Notes

- Keep the compliance calculation in SQL so the app never downloads all historical rows just to count them.
- Do not store compliance percentages; they are always derived.
- If a new migration slipped in later, regenerate types as part of that task.
