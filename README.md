# Purrfect Front (Mobile)

Expo (SDK 54) + Expo Router mobile app for the Purrfect project.

## Tech stack

- Expo SDK 54, React Native 0.81, React 19
- File-based routing via Expo Router (`app/`)
- Maps + location: `react-native-maps`, `expo-location`
- API client layer in `src/api/`

## Prerequisites

- Node.js (LTS recommended)
- Android Studio (Android emulator) and/or Xcode (iOS simulator)
- Expo Go (optional, for quick testing)

## Quick start

1) Install dependencies

```bash
npm install
```

2) Configure API base URL

Edit the API server base URL in:

- [src/config/env.ts](src/config/env.ts)

Notes:

- **Android emulator**: use `http://10.0.2.2:8000` to reach your host machine.
- **Physical device**: use your computer's LAN IP (example: `http://192.168.1.100:8000`).

3) Start the app

```bash
npm run start
```

Then open on Android/iOS/web from the Expo CLI options.

## Scripts

- `npm run start` — start Expo dev server
- `npm run android` — start and open Android
- `npm run ios` — start and open iOS
- `npm run web` — start web
- `npm run lint` — run lint
- `npm run reset-project` — Expo starter reset script (use with care)

## App routes

This app uses Expo Router (file-based routing). Main routes live in `app/`:

- `app/index.tsx` — entry
- `app/home.tsx` — home
- `app/map.tsx` — map
- `app/lost-found.tsx` — lost & found
- `app/rescues.tsx` — rescues
- `app/adopts.tsx` — adoptions
- `app/store.tsx` — store
- `app/leaderboard.tsx` — leaderboard
- `app/profile.tsx` — profile
- `app/signin.tsx`, `app/signup.tsx` — auth

Chat-style detail screens:

- `app/chats/[chatId].tsx`
- `app/adoptions/[chatId].tsx`
- `app/lost-found/[chatId].tsx`

Layout shell:

- `app/_layout.tsx`

## Source structure

- `src/api/` — API client + endpoints (`auth`, `pets`, etc.)
- `src/components/` — UI and feature components
- `src/context/` — app-wide contexts (auth)
- `src/store/` — store/cart contexts + modals
- `src/utils/` — utilities (storage)
- `src/types/` — shared TypeScript types
- `assets/` — images and app icons

## Troubleshooting

### API calls fail on device/emulator

- Ensure the backend is running and reachable from the device.
- Update `API_BASE_URL` in [src/config/env.ts](src/config/env.ts).
- If using a physical device, both devices must be on the same network.

### Map/location issues

- Ensure location permissions are granted on the device.
- If a platform-specific maps key is required for your environment, add it via the normal Expo config/plugin approach.

## Notes

- Expo Router typed routes are enabled in [app.json](app.json) (`experiments.typedRoutes`).
