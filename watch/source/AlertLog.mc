import Toybox.Application;
import Toybox.Lang;
import Toybox.Time;
import Toybox.WatchUi;

// The last alerts, newest first, kept in storage so they survive closing the app. An alert with the
// same tag as an older one replaces it, so a repeating alert does not fill the list.
module AlertLog {
    const MAX = 10;

    function list() as Array<Dictionary> {
        var stored = Application.Storage.getValue(STORE_ALERTS);
        if (stored instanceof Array) {
            return stored as Array<Dictionary>;
        }
        return [] as Array<Dictionary>;
    }

    function count() as Number {
        return list().size();
    }

    function add(title as String, body as String, tag as String, high as Boolean) as Void {
        var out = [{ "t" => title, "b" => body, "g" => tag, "h" => high, "ts" => Time.now().value() }] as Array<Dictionary>;
        var old = list();
        for (var i = 0; i < old.size() && out.size() < MAX; i += 1) {
            var sameTag = tag.length() > 0 && tag.equals(old[i]["g"]);
            if (!sameTag) {
                out.add(old[i]);
            }
        }
        Application.Storage.setValue(STORE_ALERTS, out);
        var app = Application.getApp();
        if (app instanceof BridgeApp) {
            app.onAlertsChanged();
        }
    }

    function clear() as Void {
        Application.Storage.deleteValue(STORE_ALERTS);
        var app = Application.getApp();
        if (app instanceof BridgeApp) {
            app.onAlertsChanged();
        }
    }
}

// The Alerts list: newest first. Select reopens an alert (silently, without replies).
module AlertsMenu {
    function build() as WatchUi.Menu2 {
        var menu = new WatchUi.Menu2({ :title => WatchUi.loadResource(Rez.Strings.RecentAlerts) });
        var items = AlertLog.list();
        for (var i = 0; i < items.size(); i += 1) {
            var entry = items[i];
            menu.addItem(new WatchUi.MenuItem(entry["t"] as String, entry["b"] as String, "a:" + i, null));
        }
        return menu;
    }
}

class AlertsDelegate extends WatchUi.Menu2InputDelegate {
    function initialize() {
        Menu2InputDelegate.initialize();
    }

    function onSelect(item as WatchUi.MenuItem) as Void {
        var id = item.getId();
        if (!(id instanceof String) || !id.substring(0, 2).equals("a:")) {
            return;
        }
        var index = id.substring(2, id.length()).toNumber();
        var items = AlertLog.list();
        if (index == null || index >= items.size()) {
            return;
        }
        var entry = items[index];
        WatchUi.pushView(
            new AlertView(entry["t"] as String, entry["b"] as String, false, AlertView.SILENT),
            new AlertDelegate([] as Array<String>),
            WatchUi.SLIDE_LEFT
        );
    }
}
