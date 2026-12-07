#!/usr/bin/env bash
# Runs inside the connectiq-tester image. Follows the image's own tester.sh (Xvfb, `simulator`, a short
# wait, `monkeydo`) and adds screenshots of the virtual display.
#
# Each shot is a demo build of the app: a copy of watch/ with sample Home Assistant settings, cached
# states and, for the alert variant, an alert pushed two seconds after start. The shipped app is
# not changed.
set -uo pipefail
DEVICES="${DEVICES:-fenix7 fr265 venu3}"

apt-get update -qq >/dev/null && apt-get install -y -qq xdotool >/dev/null 2>&1
openssl genrsa -out /tmp/key.pem 4096 2>/dev/null
openssl pkcs8 -topk8 -inform PEM -outform DER -in /tmp/key.pem -out /tmp/key.der -nocrypt
export DISPLAY=:1
mkdir -p /tmp/fb

# build_demo <variant: menu|alert> <device>  -> /tmp/demo-<variant>-<device>/bin/app.prg
build_demo() {
  local variant="$1" device="$2" dir="/tmp/demo-$1-$2"
  rm -rf "$dir" && mkdir -p "$dir" && cp -r /app/. "$dir/" && rm -rf "$dir/bin" && mkdir "$dir/bin"
  cat > "$dir/resources/properties.xml" <<'XML'
<resources>
    <properties>
        <property id="haUrl" type="string">https://ha.example.com</property>
        <property id="haToken" type="string">demo</property>
        <property id="entities" type="string">lock.front_door,alarm_control_panel.home,climate.living_room</property>
        <property id="scripts" type="string">script.goodnight,script.lights_off</property>
    </properties>
</resources>
XML
  local alert="false"; [ "$variant" = alert ] && alert="true"
  cat > "$dir/source/DemoSeed.mc" <<MC
import Toybox.Application;
import Toybox.Communications;
import Toybox.Lang;
import Toybox.Timer;
import Toybox.Time;

class DemoMessage {
    var data as Dictionary;
    function initialize(d as Dictionary) { data = d; }
}

(:background :glance)
module DemoStates {
    function seed() as Void {
        Application.Storage.setValue("states", {
            "lock.front_door" => { "n" => "Front Door", "s" => "Locked" },
            "alarm_control_panel.home" => { "n" => "Alarm", "s" => "Armed home" },
            "climate.living_room" => { "n" => "Living room", "s" => "21.5 C" },
            "input_select.iphone_focus" => { "n" => "iPhone Focus", "s" => "Work" }
        });
        Application.Storage.setValue("alerts", [
            { "t" => "Front door", "b" => "Someone is at the front door.", "g" => "door", "h" => true, "ts" => 1 },
            { "t" => "Washer", "b" => "Cycle finished.", "g" => "washer", "h" => false, "ts" => 1 },
            { "t" => "Package", "b" => "Delivered to the porch.", "g" => "pkg", "h" => false, "ts" => 1 }
        ]);
        Application.Storage.setValue("updated", Time.now().value());
    }
}

class DemoSeed {
    private var _timer as Timer.Timer or Null;

    function initialize() {
        _timer = null;
    }

    function run() as Void {
        if ($alert) {
            _timer = new Timer.Timer();
            _timer.start(method(:alert), 2000, false);
        }
    }

    function alert() as Void {
        PhoneMessages.onMessage(new DemoMessage({
            "t" => "alert", "title" => "Smoke alarm", "body" => "Smoke detected in the kitchen.", "r" => "On my way|Leave it|Call me", "p" => "h", "g" => "smoke"
        }) as Communications.PhoneAppMessage);
    }
}
MC
  sed -i 's/^    private var _delegate as MainDelegate or Null;/&\n    private var _demo as DemoSeed or Null;/' "$dir/source/BridgeApp.mc"
  sed -i 's/^        registerBackground();/&\n        DemoStates.seed();/' "$dir/source/BridgeApp.mc"
  sed -i 's/^        PhoneMessages.register();/&\n        _demo = new DemoSeed();\n        _demo.run();/' "$dir/source/BridgeApp.mc"
  sed -i 's/^import Toybox.Application;/&\nimport Toybox.Communications;/' "$dir/source/BridgeApp.mc"
  # No network in the demo: keep the sample states instead of fetching them.
  sed -i 's/^    function refresh() as Void {/&\n        return;/' "$dir/source/MainDelegate.mc"
  sed -i 's/^        _delegate.refresh();//' "$dir/source/BridgeApp.mc"
  sed -i 's/^    function onTemporalEvent() as Void {/&\n        return;/' "$dir/source/BackgroundService.mc"
  (cd "$dir" && monkeyc -f monkey.jungle -d "$device" -o bin/app.prg -y /tmp/key.der) || return 1
}

shot() { cp /tmp/fb/Xvfb_screen0 "/out/$1.xwd"; }

# run_variant <variant> <device>
run_variant() {
  local variant="$1" device="$2" dir="/tmp/demo-$1-$2"
  build_demo "$variant" "$device" || { echo "build failed: $variant $device" >> /out/errors.txt; return; }
  Xvfb "$DISPLAY" -screen 0 1280x1024x24 -fbdir /tmp/fb &
  simulator > "/out/simulator-$variant-$device.log" 2>&1 &
  sleep 5
  (cd "$dir" && monkeydo bin/app.prg "$device" > "/out/monkeydo-$variant-$device.log" 2>&1 &)
  sleep 12
  # No window manager here, so give the simulator's main window (the largest) the keyboard focus.
  W=""; best=0
  for w in $(xdotool search --class Simulator); do
    size=$(xdotool getwindowgeometry "$w" | awk '/Geometry/{print $2}')
    area=$(( ${size%x*} * ${size#*x} ))
    [ "$area" -gt "$best" ] && { best="$area"; W="$w"; echo "$size" > "/out/$device.geom"; }
  done
  [ -n "$W" ] && xdotool windowfocus "$W"
  xdotool mousemove 220 300; sleep 1
  if [ "$variant" != glance ]; then
    # Settings > Glance Launch Mode > Launch in Normal mode, so the app opens instead of its glance.
    xdotool mousemove 73 12 click 1; sleep 1
    xdotool mousemove 140 533; sleep 1
    xdotool mousemove 330 533; sleep 1
    xdotool mousemove 380 533 click 1
    sleep 4
  fi
  case "$variant" in
    glance)
      shot "$device-0-glance" ;;
    menu)
      shot "$device-1-menu"
      xdotool key Down Down; sleep 2; shot "$device-2-menu-scrolled"
      xdotool key Down Down Down; sleep 2; shot "$device-3-menu-scripts" ;;
    focus)
      xdotool mousemove 208 300 click 1; sleep 2; shot "$device-6-focus" ;;
    history)
      xdotool key Down; sleep 3; xdotool mousemove 208 300 click 1; sleep 2; shot "$device-7-alerts" ;;
    alert)
      shot "$device-4-alert"
      xdotool mousemove 208 300 click 1; sleep 2; shot "$device-5-replies" ;;
  esac
  pkill -f MonkeyDoDeux; pkill -x shell; pkill -x simulator; pkill Xvfb; sleep 2
}

for d in $DEVICES; do
  run_variant glance "$d"
  run_variant menu "$d"
  run_variant alert "$d"
  run_variant focus "$d"
  run_variant history "$d"
done
echo captured
