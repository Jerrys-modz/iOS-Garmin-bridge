#!/usr/bin/env bash
# Runs inside the connectiq-tester image: compile, boot the simulator on a virtual display, load the
# app and take screenshots of the whole display into /out.
set -uo pipefail
DEVICE="${DEVICE:-fenix7}"

openssl genrsa -out /tmp/key.pem 2048 2>/dev/null
openssl pkcs8 -topk8 -inform PEM -outform DER -in /tmp/key.pem -out /tmp/key.der -nocrypt
/connectiq/bin/monkeyc -f monkey.jungle -o /tmp/bridge.prg -y /tmp/key.der -d "$DEVICE" -w || exit 1

cat /connectiq/bin/tester.sh > /out/tester.txt 2>&1
ls /usr/local/bin / > /out/ls.txt 2>&1
cat /usr/local/bin/* 2>/dev/null | head -80 > /out/entrypoint.txt
export DISPLAY=:99
mkdir -p /tmp/fb
Xvfb :99 -screen 0 1280x1024x24 -fbdir /tmp/fb &
sleep 3
simulator > /out/simulator.log 2>&1 &
sleep 8
cp /tmp/fb/Xvfb_screen0 /out/01-simulator-started.xwd
( sleep 2; printf 'ciq\n'; sleep 4; printf 'push /tmp/bridge.prg GARMIN/APPS/BRIDGE.PRG\n'; sleep 8; printf 'uptime\n'; sleep 20 ) | timeout 45 /connectiq/bin/shell --transport=tcp --transport_args=127.0.0.1:1234 > /out/shell-help.txt 2>&1
cp /tmp/fb/Xvfb_screen0 /out/after-hello.xwd
pkill -f MonkeyDoDeux; sleep 2
apt-get update -qq >/dev/null && apt-get install -y -qq xdotool >/dev/null 2>&1
xdotool mousemove 18 12 click 1
sleep 2
cp /tmp/fb/Xvfb_screen0 /out/menu-file.xwd
xdotool key Escape
xdotool mousemove 73 12 click 1
sleep 2
cp /tmp/fb/Xvfb_screen0 /out/menu-settings.xwd
xdotool key Escape
xdotool mousemove 150 12 click 1
sleep 2
cp /tmp/fb/Xvfb_screen0 /out/menu-simulation.xwd
echo captured
