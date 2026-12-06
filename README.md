# Garmin Bridge

An Expo (React Native, TypeScript) iPhone app plus a Garmin Connect IQ watch app that put Home Assistant on a Garmin watch. This repo is Workstream B and C of [docs/project-scope.md](docs/project-scope.md): iPhone notifications on a Garmin watch are read-only in the US, so this adds a second channel for Home Assistant states, scripts and Focus sync. Workstream A (Apple Health to Garmin Connect) lives in the SparkyFitness fork, not here.

## Layout

| Path | What |
| --- | --- |
| `src/app` | Expo Router screens: overview, Home Assistant settings, Focus guide |
| `src/domain` | Pure logic: config parsing, watch message wire format, Focus commands |
| `src/ha` | Home Assistant REST client (states, run script, set helper) |
| `src/storage` | Settings file plus the token in the keychain |
| `src/watch` | Watch link: channel interface, Connect IQ channel, service that forwards alerts and handles replies |
| `modules/connectiq` | Local Expo module (Swift) around Garmin's Connect IQ iOS SDK |
| `watch/` | Connect IQ app in Monkey C (stage B1) |
| `docs/` | Scope, Focus sync steps, native module plan |

## Status

- Phone app: settings, state list, script buttons, alert forwarding and reply handling. Typecheck, lint and 33 unit tests pass.
- Watch app (`watch/`): list, glance, background refresh, alert and reply views. Written but never compiled or run (no Connect IQ SDK here); treat it as a first draft.
- Watch link (stage B2): Swift module written against Garmin's headers, autolinks in `expo prebuild`, but never compiled (no Xcode here). See [docs/native-module.md](docs/native-module.md) and [docs/alerts.md](docs/alerts.md).

## Run

```bash
npm install
npm run fetch:ciq        # Garmin's SDK, needed for a device build
npm run typecheck && npm run lint && npm test
npx expo start            # or: npx expo run:ios
```

The watch app is built with the Connect IQ SDK (VS Code Monkey C extension): open `watch/`, run "Monkey C: Build for Device" or sideload the `.prg`. Set the Home Assistant address (https only), token, entities and scripts in Garmin Connect Mobile.

## CI

- `ci.yml`: typecheck, lint, unit tests and `expo-doctor` on every pull request and push to main.
- `screenshots.yml`: builds the app for the iOS simulator on a macOS runner (this is the first place the Swift module is compiled) and screenshots four screens in light and dark. A `demo-mode` file in the app's documents folder fills the screens with sample values (`src/demo.ts`), since the simulator has no Home Assistant or watch. Runs on pull requests that touch the app, the native module or the workflow, and by hand.
- `eas-build.yml`: manual EAS cloud build (needs the `EXPO_TOKEN` secret and a linked EAS project).

## Limits

No interception of stock iOS notifications, no silent iMessage sends, and nothing works without Garmin Connect Mobile on the phone. See the scope for the full list.
