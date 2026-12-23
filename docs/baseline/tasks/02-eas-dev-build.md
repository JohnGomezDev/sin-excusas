# 02 — EAS project, credentials and first development build

- **Phase:** 0 — Foundation
- **Depends on:** 01
- **Spec:** §3.4, §3.5, §8.2
- **User action required:** yes (EAS login, upload/confirm FCM credentials, install and open the APK on a physical Android phone)

## Goal

Link the app to Expo Application Services (EAS), register the environment variables and FCM push credentials, and produce a first **development build** APK that runs on a real Android device and loads the JavaScript bundle from the local Metro server.

## Scope

- [x] Confirm with the user that they are logged in to EAS from their terminal (`npx eas-cli@latest login` / `eas whoami`). Never ask for their Expo password or tokens.
- [x] Run `eas init` to create/link the Expo project and write the `projectId` into `app.json` (`extra.eas.projectId`). Keep `owner` if the account requires it.
- [x] Create the EAS environment variables for `development`, `preview` and `production` (or the profiles in use):
  - `EXPO_PUBLIC_SUPABASE_URL` (plaintext / visible)
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY` (plaintext / visible — publishable key)
  - Use the values from the local `.env`. Never store any secret key in `EXPO_PUBLIC_*` variables.
- [x] Upload the FCM V1 service account key to EAS credentials for Android (development and production): `eas credentials` → Android → Google Service Account → FCM V1 → upload the JSON from `~/Documentos/Secrets/sin-excusas-…-firebase-adminsdk-….json`, or upload it from the Expo dashboard (Project → Credentials → Android → FCM V1 service account key). Do **not** copy the key into the repository.
- [x] Verify `eas.json` profiles produce APKs (`android.buildType: "apk"`) and that `google-services.json` is present at the path configured in `app.json` during the EAS build (supplied out-of-band; not tracked in Git).
- [x] Run the first cloud development build: `npx eas-cli@latest build -p android --profile development`. EAS generates the Android keystore on first use; let EAS manage it.
- [x] When the build finishes, get the APK/install link, share it with the user, and guide them to:
  - install it on the Android phone (allow installing apps from unknown sources),
  - open the development client, connect to the local Metro server (`npm start` → scan QR or enter the URL).
- [x] Confirm the placeholder screen renders on the device and that reloading from Metro works.

## Acceptance criteria

- `eas build:list` shows a successful Android `development` build.
- The development client opens on the user's physical phone and displays the app bundle served from the local machine.
- FCM V1 credentials are attached to the EAS Android project (visible in EAS credentials), and the key file is not in the repository.
- Environment variables are available in the cloud build (`EXPO_PUBLIC_SUPABASE_URL` resolves at runtime).

## Notes

- Every change to native configuration (`app.json` plugins, permissions, `googleServicesFile`, `minSdkVersion`) requires rebuilding the development client. Pure JS/TS changes only need a Metro reload.
- Expo Go cannot be used for this project (remote push and the chosen OAuth redirect flow are unsupported there).
- Budget the EAS free plan build minutes; avoid unnecessary rebuilds during feature work.
