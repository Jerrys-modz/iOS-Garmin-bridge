# Watch link (stage B2)

`src/watch/channel.ts` defines `WatchChannel`. The app uses a stub until a native module registers a real one with `setWatchChannel`.

## Plan

1. Download `ConnectIQ.xcframework` from Garmin's [connectiq-companion-app-sdk-ios](https://github.com/garmin/connectiq-companion-app-sdk-ios).
2. Create a local Expo module (`npx create-expo-module --local`) that wraps it in Swift: device selection through Garmin Connect Mobile, `registerForAppMessages`, `sendMessage`.
3. Add a config plugin that sets the URL scheme Garmin Connect Mobile returns to and `LSApplicationQueriesSchemes: gcm-ciq`.
4. Expose `send(message)` and an `onMessage` event using `encodeWatchMessage` / `decodeWatchMessage`.
5. Build with a development build (`eas build --profile development`); Expo Go cannot load it.

iOS suspends background apps, so push to the watch is best effort. The watch app's own polling (stage B1) stays the baseline.
