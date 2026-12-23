# 22 — Push notifications on the client

- **Phase:** 3 — Features
- **Depends on:** 08 (backend sender), 13, 15, 20 (swap detail route)
- **Spec:** §6.6, §3.2, §7.1
- **User action required:** yes for verification (accept the notification permission on the phone; optionally use a second test device/account)

## Goal

Wire the device side of push notifications: permissions, Android channels, Expo push token registration with Supabase, foreground presentation, and navigation when a notification is tapped (daily reminder → Today, swap events → swap request detail).

## Scope

- [x] Dependencies installed in task 01: `expo-notifications`, `expo-device`, `expo-constants`; verify the `expo-notifications` config plugin (icon, color) and `google-services.json` are in place in `app.json`; any native config change requires rebuilding the development build.
- [x] `src/features/notifications/`:
  - **Channels (Android):** on app start, create the two channels expected by the Edge Function payloads: `reminders` ("Recordatorios", high/default importance, Spanish description) and `swaps` ("Intercambios", high importance). Channel ids must match those used in task 08.
  - **Foreground handler:** `Notifications.setNotificationHandler` configured with the current SDK API (`shouldShowBanner`, `shouldShowList`, `shouldPlaySound`, `shouldSetBadge`) so notifications are visible while the app is open.
  - **Permission flow:** request permission contextually after the user joins a household (not at first launch before login), with a brief Spanish explanation of why (daily task reminders and swap requests). On Android 13+ this triggers the system `POST_NOTIFICATIONS` prompt. If denied, the app remains fully functional; expose the current status in Ajustes ("Notificaciones activas" / "Notificaciones desactivadas") with a button that opens the system settings screen. Re-check permission status when the app returns to foreground.
  - **Token registration:** when authenticated with a household and permission is granted, obtain the Expo push token with `getExpoPushTokenAsync({ projectId })` (projectId from `expo-constants` config) and register it through the `register_push_token` RPC. Handle token refresh (`addPushTokenListener`) and re-registration after login/reinstall. Skip gracefully on emulators/simulators without push support or when offline, retrying later.
  - **Sign-out:** call `unregister_push_token` for the device token before/while signing out (task 13 extension point) so the next user of the phone does not receive the previous user's notifications; do not fail sign-out if the network call fails.
  - **Tap handling:** listen for notification responses (cold start via the last notification response API and warm start via the response listener) and route using Expo Router:
    - `data.type === 'daily_reminder'` → **Hoy** tab.
    - `data.type === 'swap'` with `swapRequestId` → swap detail `(app)/swaps/[id]`; if the user is no longer a party/household, fall back safely to the swaps tab/home without crashing.
    - Ignore responses while signed out; avoid double navigation when the same response is read twice.
- [x] **Ajustes** notification card: status (permission granted/denied, token registered), button to open system settings when denied, short Spanish explanation of when notifications are sent.
- [x] Testing utilities/docs: how to send a test push to the registered Expo token (Expo push tool or a documented `curl` to `https://exp.host/--/api/v2/push/send` with the device token), and how to trigger the reminder function manually for a test hour.
- [x] No secrets in the app; only the Expo push token and public runtime config are used.

## Acceptance criteria

- On a physical Android device with the development build (and later the production APK), accepting the permission registers an active token row in `push_tokens` for the signed-in user; denying it leaves the app fully usable and shows the denied status in Ajustes.
- Sending a test reminder push (via the backend function or documented curl) displays the notification when the app is closed, in background and foreground; tapping it opens the **Hoy** tab. A reminder is omitted when the member has nothing pending (backend rule from task 08).
- Triggering a swap request/acceptance/rejection/cancellation delivers the immediate push to the right user; tapping it opens that swap request detail.
- Signing out unregisters/removes the token; a second user signing in on the same device registers their own token and receives only their notifications.
- Channels show Spanish names in Android system notification settings; typecheck, lint and tests pass.

## Notes

- Expo Push Service requires the FCM V1 credentials from task 02 for EAS builds; pushes do not work in Expo Go (expected — use the development or production build).
- There is no per-user reminder-hour configuration in v1: the hour is set per household by the admin (task 21).
- Swaps produce immediate notifications only; no reminder is sent for pending swap requests besides the notification at creation.
