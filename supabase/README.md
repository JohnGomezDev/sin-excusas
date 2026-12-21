# Supabase directory

- `migrations/` — versioned SQL migrations (apply in filename order).
- `functions/send-push/` — Edge Function for daily reminders and swap push notifications.
- `tests/database/` — pgTAP database test suite (`npm run test:db`).
- `config.jsonc` — Supabase CLI v3 project configuration.

See [`../docs/BACKEND.md`](../docs/BACKEND.md) for the full backend workflow, RPC catalogue, error codes and push deployment notes.
