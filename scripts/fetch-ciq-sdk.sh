#!/usr/bin/env bash
# Downloads Garmin's Connect IQ iOS SDK into the native module. The SDK is Garmin's, so it is not committed.
set -euo pipefail
dest="$(cd "$(dirname "$0")/.." && pwd)/modules/connectiq/ios/Frameworks"
if [ -d "$dest/ConnectIQ.xcframework" ]; then exit 0; fi
tmp="$(mktemp -d)"
git clone --depth 1 https://github.com/garmin/connectiq-companion-app-sdk-ios "$tmp/sdk"
mkdir -p "$dest"
cp -R "$tmp/sdk/ConnectIQ.xcframework" "$dest/"
rm -rf "$tmp"
echo "ConnectIQ.xcframework installed in $dest"
