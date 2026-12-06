# Watch link (stage B2)

`modules/connectiq` is a local Expo module (Swift) around Garmin's Connect IQ iOS SDK. `src/watch/connectIqChannel.ts` wraps it as a `WatchChannel`; without the module (Expo Go, tests) `src/watch/index.ts` falls back to a stub, so the rest of the app still runs.

## Build

1. `npm run fetch:ciq` downloads `ConnectIQ.xcframework` from Garmin into `modules/connectiq/ios/Frameworks` (git-ignored; EAS runs it in `eas-build-post-install`).
2. `npx expo run:ios` or `eas build --profile development`. Expo Go cannot load it.
3. Install the watch app (`watch/`) on the watch, open the app, go to Watch, tap Choose watch. Garmin Connect Mobile opens, then returns through the `garminbridge-ciq` URL scheme (`app.json`).

## Status

The Swift file is written against the SDK headers but has not been compiled: this environment has no Xcode. Expect to fix small Swift import-name issues on the first build. The TypeScript side is covered by unit tests with a fake native module.

iOS suspends background apps, so alerts are best effort. The `bluetooth-central` background mode helps while the watch link is connected; the watch app's own polling remains the baseline.
