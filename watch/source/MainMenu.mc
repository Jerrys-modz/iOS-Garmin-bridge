import Toybox.Application;
import Toybox.Lang;
import Toybox.WatchUi;

// Builds the main list: one row per entity (with its state as the sub label),
// then one row per script (tap to run).
module MainMenu {
    // "None" or how many alerts are in the history.
    function alertsSummary() as String {
        var n = AlertLog.count();
        return n == 0 ? WatchUi.loadResource(Rez.Strings.NoAlerts) as String : n.toString();
    }

    function build() as WatchUi.Menu2 {
        var menu = new WatchUi.Menu2({ :title => WatchUi.loadResource(Rez.Strings.AppName) });

        if (!HaConfig.isConfigured()) {
            menu.addItem(new WatchUi.MenuItem(WatchUi.loadResource(Rez.Strings.NotConfigured), null, "none", null));
            return menu;
        }

        menu.addItem(new WatchUi.MenuItem(WatchUi.loadResource(Rez.Strings.Focus), FocusMenu.current(), "focus", null));
        menu.addItem(new WatchUi.MenuItem(WatchUi.loadResource(Rez.Strings.RecentAlerts), alertsSummary(), "alerts", null));

        var cached = Application.Storage.getValue(STORE_STATES);
        var ids = HaConfig.entityIds();
        for (var i = 0; i < ids.size(); i += 1) {
            var label = ids[i];
            var sub = "...";
            if (cached instanceof Dictionary) {
                var entry = cached[ids[i]];
                if (entry instanceof Dictionary) {
                    label = entry["n"] as String;
                    sub = entry["s"] as String;
                }
            }
            menu.addItem(new WatchUi.MenuItem(label, sub, "e:" + ids[i], null));
        }

        var scripts = HaConfig.scriptIds();
        var tap = WatchUi.loadResource(Rez.Strings.TapToRun);
        for (var i = 0; i < scripts.size(); i += 1) {
            menu.addItem(new WatchUi.MenuItem(scripts[i], tap, "s:" + scripts[i], null));
        }
        return menu;
    }
}
