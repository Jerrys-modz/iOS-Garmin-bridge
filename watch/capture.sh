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
# Baseline: does a trivial test app run through the image's own path?
mkdir -p /tmp/hello/source /tmp/hello/resources/drawables /tmp/hello/resources/strings
cp /app/resources/drawables/* /tmp/hello/resources/drawables/ 2>/dev/null
cat > /tmp/hello/manifest.xml <<'XML'
<?xml version="1.0"?>
<iq:manifest xmlns:iq="http://www.garmin.com/xml/connectiq" version="3">
    <iq:application entry="HelloApp" id="b43d2a5ecd6f44c4a1ddbef45471a099" launcherIcon="@Drawables.LauncherIcon" minApiLevel="3.4.0" name="@Strings.AppName" type="watch-app" version="0.1.0">
        <iq:products><iq:product id="fenix7"/></iq:products>
        <iq:permissions/><iq:languages/><iq:barrels/>
    </iq:application>
</iq:manifest>
XML
echo 'project.manifest = manifest.xml' > /tmp/hello/monkey.jungle
echo '<strings><string id="AppName">Hello</string></strings>' > /tmp/hello/resources/strings/strings.xml
echo '<drawables><bitmap id="LauncherIcon" filename="launcher_icon.png"/></drawables>' > /tmp/hello/resources/drawables/drawables.xml
cat > /tmp/hello/source/HelloApp.mc <<'MC'
import Toybox.Application;
import Toybox.Lang;
import Toybox.Test;
import Toybox.WatchUi;
class HelloApp extends Application.AppBase {
    function initialize() { AppBase.initialize(); }
    function getInitialView() as [Views] or [Views, InputDelegates] { return [new WatchUi.View()]; }
}
(:test)
function passes(logger as Test.Logger) as Boolean { return true; }
MC
(cd /tmp/hello && /connectiq/bin/monkeyc -f monkey.jungle -o /tmp/hello.prg -y /tmp/key.der -d fenix7 -t > /out/hello-compile.txt 2>&1)
timeout 60 /connectiq/bin/monkeydo /tmp/hello.prg fenix7 -t > /out/hello-test.txt 2>&1; echo "exit $?" >> /out/hello-test.txt
import -window root -crop 446x607+0+0 +repage /out/after-hello.png
pkill -f MonkeyDoDeux; sleep 2
ps aux > /out/ps-before.txt
(timeout 60 bash -x /connectiq/bin/monkeydo /tmp/bridge.prg "$DEVICE" > /out/monkeydo.log 2>&1; echo "monkeydo exit $?" >> /out/monkeydo.log) &
for t in 1 2 3 4 5 6; do
  sleep 10
  xdotool mousemove $((150 + t * 20)) $((250 + t * 10)) 2>/dev/null
  import -window root -crop 446x607+0+0 +repage "/out/app-$t.png"
done
/connectiq/bin/monkeyc -f monkey.jungle -o /tmp/test.prg -y /tmp/key.der -d "$DEVICE" -t 2>&1 | tail -5 > /out/test-compile.txt
timeout 90 /connectiq/bin/monkeydo /tmp/test.prg "$DEVICE" -t > /out/monkeydo-test.log 2>&1; echo "exit $?" >> /out/monkeydo-test.log
import -window root -crop 446x607+0+0 +repage /out/after-test.png
echo captured
