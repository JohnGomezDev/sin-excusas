# Push notifications — manual testing guide

This guide explains how to verify the client push integration (task 22) against the development build without committing any secret.

## Prerequisites

- A physical Android device (API 26+) with the **development build** installed. Expo Go and emulators cannot receive Expo push tokens.
- A signed-in user who belongs to a household and has accepted the notification permission.
- The `send-push` Edge Function deployed and the Vault secrets `send_push_url` / `send_push_secret` configured (see [`BACKEND.md`](./BACKEND.md#push-backend)).

## 1. Verify token registration

The first time the user enters the app with a household, Android shows the notification permission dialog automatically. After accepting it, open **Ajustes → Notificaciones**. It should display **"Notificaciones activas"**.

To inspect the registered token in the Supabase SQL editor (read-only, never paste secrets into chat):

```sql
select p.expo_token, p.device_name, p.is_active, pr.email
from public.push_tokens p
join public.profiles pr on pr.id = p.user_id
where p.is_active = true
order by p.updated_at desc;
```

## 2. Send a test reminder push directly with curl

Replace `<EXPO_TOKEN>` with the token from the query above. This simulates the payload sent by the Edge Function (`data.type = daily_reminder`).

```bash
curl -X POST https://exp.host/--/api/v2/push/send \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -d '{
    "to": "<EXPO_TOKEN>",
    "title": "Tus tareas de hoy",
    "body": "Hoy te toca: Cena, Aseo",
    "data": { "type": "daily_reminder", "businessDate": "2026-12-21" },
    "channelId": "reminders",
    "sound": "default"
  }'
```

Expected result:

- The notification appears when the app is closed, in the background and in the foreground.
- Tapping it opens the **Hoy** tab.
- Android system settings → Apps → Sin Excusas → Notifications show the two Spanish channels **Recordatorios** and **Intercambios**.

## 3. Send a test swap push

Use `data.type = "swap"` with a real request id visible to the recipient and the `swaps` channel:

```bash
curl -X POST https://exp.host/--/api/v2/push/send \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -d '{
    "to": "<EXPO_TOKEN>",
    "title": "Nueva solicitud de intercambio",
    "body": "Ana quiere intercambiar Cena contigo",
    "data": { "type": "swap", "swapRequestId": "<SWAP_REQUEST_ID>" },
    "channelId": "swaps",
    "sound": "default"
  }'
```

Tapping it must open `/swaps/<SWAP_REQUEST_ID>`. If the user is no longer a party or no longer belongs to the household, the app shows the friendly not-found screen instead of crashing.

## 4. Trigger the real reminder function manually

The hourly cron runs at `0 * * * *` UTC. To test immediately without waiting:

1. Temporarily set the household reminder hour to the current hour in Bogotá (`America/Bogota`, UTC-5):

```sql
update public.households
set reminder_hour = extract(hour from now() at time zone 'America/Bogota')::smallint
where id = '<HOUSEHOLD_ID>';
```

2. Invoke the Edge Function with the shared secret (kept in your local terminal/vault, never committed):

```bash
curl -X POST "https://<project-ref>.supabase.co/functions/v1/send-push" \
  -H "Content-Type: application/json" \
  -H "x-push-secret: <PUSH_CRON_SECRET>" \
  -d '{"mode":"reminder"}'
```

Alternatively, from the SQL editor as the postgres role:

```sql
select public.run_hourly_reminder();
```

Notes:

- The reminder is skipped for members with no pending tasks today or with all tasks completed.
- A member receives at most one reminder per business day (`notification_log` idempotency); running the function again on the same day sends nothing.
- Restore the household's desired reminder hour afterwards (the admin can change it in **Administrar → Hogar**).

## 5. Sign-out cleanup

1. Sign out in **Ajustes**. The app calls `unregister_push_token` before closing the local session.
2. Check that the token row has `is_active = false` for that user.
3. Sign in with another account on the same device and accept notifications; the same device token is re-registered for the new user and the previous user stops receiving pushes on that device.
