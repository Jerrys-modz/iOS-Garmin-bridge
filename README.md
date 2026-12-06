# Garmin Bridge

An Expo (React Native, TypeScript) iPhone app plus a Garmin Connect IQ watch app that put Home Assistant on a Garmin watch. This repo is Workstream B and C of [docs/project-scope.md](docs/project-scope.md): iPhone notifications on a Garmin watch are read-only in the US, so this adds a second channel for Home Assistant states, scripts and Focus sync. Workstream A (Apple Health to Garmin Connect) lives in the SparkyFitness fork, not here.

## Layout

| Path | What |
| --- | --- |
| `src/app` | Expo Router screens: overview, Home Assistant settings, Focus guide |
| `src/domain` | Pure logic: config parsing, watch message wire format, Focus commands |
| `src/ha` | Home Assistant REST client (states, run script, set helper) |
| `src/storage` | Settings file plus the token in the keychain |
| `src/watch` | `WatchChannel` interface; the native Connect IQ link plugs in here |
| `watch/` | Connect IQ app in Monkey C (stage B1) |
| `docs/` | Scope, Focus sync steps, native module plan |

## Status

- Phone app: settings, state list and script buttons work against Home Assistant. Typecheck, lint and 16 unit tests pass.
- Watch app (`watch/`): written but not yet compiled or run. Nothing in the build environment had the Connect IQ SDK, so treat it as a first draft.
- Watch link (stage B2): not built. It needs a local Expo module around Garmin's Connect IQ iOS SDK; see [docs/native-module.md](docs/native-module.md).

## Run

```bash
npm install
npm run typecheck && npm run lint && npm test
npx expo start            # or: npx expo run:ios
```

The watch app is built with the Connect IQ SDK (VS Code Monkey C extension): open `watch/`, run "Monkey C: Build for Device" or sideload the `.prg`. Set the Home Assistant address (https only), token, entities and scripts in Garmin Connect Mobile.

## Limits

No interception of stock iOS notifications, no silent iMessage sends, and nothing works without Garmin Connect Mobile on the phone. See the scope for the full list.
