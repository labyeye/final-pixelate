# Pixelate Nest mobile app

Expo (SDK 58) app for the Pixelate Nest dashboard.

## Run on a phone

1. Use Node 22, 24 or 26 (Expo does not support 23 or 25).
2. Install **Expo Go** from the App Store or Play Store.
3. Start the dashboard: `cd ../dashboard && npm run dev` (port 9002).
4. Start the app: `npm install && npm start`, then scan the QR code. The phone and the computer must be on the same Wi-Fi.

In development the app calls the dashboard on the computer that runs Expo. To use another server, put
`EXPO_PUBLIC_API_URL=https://example.com/api` in `.env.local`. Release builds use
`https://backend.pixelatenest.com/api`.

On Android 17, allow **Local network** (nearby devices) for Expo Go, or sign-in says "No connection to the server".

## Checks

`npm run typecheck`, `npm run lint`, `npm test`, `npx expo-doctor`

## Builds

`android/` and `ios/` are generated from `app.json`, so do not edit them by hand.

- Cloud: `npx eas-cli build -p android` or `-p ios` (needs a free Expo account)
- This computer: `npm run build:android` or `npm run build:ios` (iOS needs Xcode 26.4 or newer)
