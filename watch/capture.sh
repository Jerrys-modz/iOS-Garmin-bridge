#!/usr/bin/env bash
# Runs inside the connectiq-tester image. Follows the image's own tester.sh (compile, Xvfb on :1,
# `simulator`, a short wait, `monkeydo`) and adds screenshots of the virtual display.
set -uo pipefail
DEVICE="${DEVICE:-fenix7}"

openssl genrsa -out /tmp/key.pem 4096 2>/dev/null
openssl pkcs8 -topk8 -inform PEM -outform DER -in /tmp/key.pem -out /tmp/key.der -nocrypt
mkdir -p bin
monkeyc -f monkey.jungle -d "$DEVICE" -o bin/app.prg -y /tmp/key.der || exit 1

export DISPLAY=:1
mkdir -p /tmp/fb
Xvfb "$DISPLAY" -screen 0 1280x1024x24 -fbdir /tmp/fb &
simulator > /out/simulator.log 2>&1 &
sleep 5
cp /tmp/fb/Xvfb_screen0 /out/01-booted.xwd

monkeydo bin/app.prg "$DEVICE" > /out/monkeydo.log 2>&1 &
for t in 1 2 3 4; do
  sleep 8
  cp /tmp/fb/Xvfb_screen0 "/out/02-app-$t.xwd"
done
echo captured
