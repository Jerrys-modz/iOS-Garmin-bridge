import Toybox.Application;
import Toybox.Lang;
import Toybox.WatchUi;

// The Focus list: one row per Focus plus "Turn off". Picking one fires the garmin_bridge_focus
// event in Home Assistant; an automation there sends the command to the iPhone, whose Shortcut
// changes the real Focus (docs/focus-sync.md).
module FocusMenu {
    const MODES = ["Do Not Disturb", "Sleep", "Work", "Personal", "Driving"];

    // The Focus Home Assistant last reported, or "Off" / "..." when unknown.
    function current() as String {
        var cached = Application.Storage.getValue(STORE_STATES);
        if (cached instanceof Dictionary) {
            var entry = cached[FOCUS_ENTITY];
            if (entry instanceof Dictionary && entry["s"] instanceof String) {
                return entry["s"] as String;
            }
        }
        return "...";
    }

    function build() as WatchUi.Menu2 {
        var now = current();
        var menu = new WatchUi.Menu2({ :title => WatchUi.loadResource(Rez.Strings.Focus) });
        for (var i = 0; i < MODES.size(); i += 1) {
            var sub = now.equals(MODES[i]) ? WatchUi.loadResource(Rez.Strings.On) : null;
            menu.addItem(new WatchUi.MenuItem(MODES[i], sub, "m:" + MODES[i], null));
        }
        menu.addItem(new WatchUi.MenuItem(WatchUi.loadResource(Rez.Strings.FocusOff), null, "off", null));
        return menu;
    }
}

class FocusDelegate extends WatchUi.Menu2InputDelegate {
    private var _firer as EventFirer or Null;
    private var _item as WatchUi.MenuItem or Null;

    function initialize() {
        Menu2InputDelegate.initialize();
    }

    function onSelect(item as WatchUi.MenuItem) as Void {
        var id = item.getId();
        if (!(id instanceof String)) {
            return;
        }
        var mode = "";
        var on = true;
        if (id.equals("off")) {
            mode = FocusMenu.current();
            on = false;
            // Nothing to turn off when no Focus is on.
            if (FocusMenu.MODES.indexOf(mode) < 0) {
                WatchUi.popView(WatchUi.SLIDE_DOWN);
                return;
            }
        } else if (id.substring(0, 2).equals("m:")) {
            mode = id.substring(2, id.length());
        } else {
            return;
        }
        _item = item;
        item.setSubLabel(WatchUi.loadResource(Rez.Strings.Loading));
        WatchUi.requestUpdate();
        _firer = new EventFirer(method(:onFocusSent));
        _firer.fire(FOCUS_EVENT, { "mode" => mode, "on" => on });
    }

    function onFocusSent(ok as Boolean) as Void {
        if (_item != null) {
            _item.setSubLabel(WatchUi.loadResource(ok ? Rez.Strings.Requested : Rez.Strings.Failed));
            WatchUi.requestUpdate();
        }
    }
}
