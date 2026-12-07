/** Garmin Connect Mobile returns to the app with a URL that is not a screen; send it to Home. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  return path.includes('device-select-resp') ? '/' : path;
}
