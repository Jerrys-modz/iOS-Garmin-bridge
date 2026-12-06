This is an Expo (SDK 58) / React Native TypeScript app plus a Monkey C Connect IQ app in `watch/`.

- Expo changes every SDK. Before touching an Expo or React Native API, check https://docs.expo.dev/llms.txt and the versioned docs for the `expo` major in `package.json`.
- Install packages with `npx expo install <package>`.
- Routes live in `src/app/` (Expo Router); everything else stays outside it. Use the `@/` alias for `src/`.
- `ios/` and `android/` are generated; never edit them. Configure native behaviour in `app.json` and config plugins.
- Keep logic pure in `src/domain` and `src/ha` and test it in `__tests__` folders. Native or network I/O stays at the edges.
- The wire format in `src/domain/watchMessage.ts` and the keys in `watch/` must change together.
- Run `npm run typecheck`, `npm run lint` and `npm test` before finishing.
