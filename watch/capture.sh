#!/usr/bin/env bash
# Runs inside the connectiq-tester image: compile, boot the simulator on a virtual display, load the
# app and take screenshots of the whole display into /out.
set -uo pipefail
DEVICE="${DEVICE:-fenix7}"

apt-get update -qq >/dev/null && apt-get install -y -qq imagemagick xdotool x11-utils >/dev/null 2>&1
openssl genrsa -out /tmp/key.pem 2048 2>/dev/null
openssl pkcs8 -topk8 -inform PEM -outform DER -in /tmp/key.pem -out /tmp/key.der -nocrypt
/connectiq/bin/monkeyc -f monkey.jungle -o /tmp/bridge.prg -y /tmp/key.der -d "$DEVICE" -w || exit 1

cat /connectiq/bin/tester.sh > /out/tester.txt 2>&1
ls /usr/local/bin / > /out/ls.txt 2>&1
cat /usr/local/bin/* 2>/dev/null | head -80 > /out/entrypoint.txt
export DISPLAY=:99
Xvfb :99 -screen 0 1280x1024x24 &
sleep 3
simulator > /out/simulator.log 2>&1 &
sleep 8
import -window root /out/01-simulator-started.png
ps aux > /out/ps-before.txt
(timeout 60 bash -x /connectiq/bin/monkeydo /tmp/bridge.prg "$DEVICE" > /out/monkeydo.log 2>&1; echo "monkeydo exit $?" >> /out/monkeydo.log) &
sleep 25
ps aux > /out/ps-after.txt
(ss -ltnp || netstat -ltnp) > /out/ports.txt 2>&1
cp /root/.Garmin/ConnectIQ/*.log /out/ 2>/dev/null; ls -la /root/.Garmin/ConnectIQ > /out/garmin-dir.txt 2>&1
import -window root -crop 446x607+0+0 +repage /out/app.png
xwininfo -root -tree > /out/windows.txt 2>&1
cat /proc/net/tcp > /out/proc-net-tcp.txt; ls /tmp > /out/tmp-ls.txt
timeout 10 /connectiq/bin/shell --transport=tcp --transport_args=127.0.0.1:1234 > /out/shell.txt 2>&1 < /dev/null; echo "shell exit $?" >> /out/shell.txt
pkill -f MonkeyDoDeux; sleep 2
/connectiq/bin/monkeyc -f monkey.jungle -o /tmp/test.prg -y /tmp/key.der -d "$DEVICE" -t 2>&1 | tail -5 > /out/test-compile.txt
timeout 90 /connectiq/bin/monkeydo /tmp/test.prg "$DEVICE" -t > /out/monkeydo-test.log 2>&1; echo "exit $?" >> /out/monkeydo-test.log
import -window root -crop 446x607+0+0 +repage /out/after-test.png
echo captured
