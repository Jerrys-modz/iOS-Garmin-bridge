import Toybox.Application;
import Toybox.Lang;
import Toybox.WatchUi;

// Handles taps on the main list: selecting an entity refreshes all states,
// selecting a script runs it in Home Assistant.
class MainDelegate extends WatchUi.Menu2InputDelegate {
    private var _menu as WatchUi.Menu2;
    private var _fetcher as StateFetcher or Null;
    private var _runner as ScriptRunner or Null;
    private var _runningItem as WatchUi.MenuItem or Null;
    private var _runningIndex as Number = -1;

    function initialize(menu as WatchUi.Menu2) {
        Menu2InputDelegate.initialize();
        _menu = menu;
    }

    // Fetch fresh states now (on open, after a settings change, or on tap).
    function refresh() as Void {
        if (!HaConfig.isConfigured()) {
            return;
        }
        _fetcher = new StateFetcher(HaConfig.fetchIds(), method(:onFetched));
        _fetcher.start();
    }

    function onFetched(results as Dictionary) as Void {
        saveStates(results);
        showStates();
    }

    // Copies the cached states into the visible rows.
    function showStates() as Void {
        setSubLabelById("alerts", MainMenu.alertsSummary());
        var cached = Application.Storage.getValue(STORE_STATES);
        if (!(cached instanceof Dictionary)) {
            WatchUi.requestUpdate();
            return;
        }
        var ids = HaConfig.entityIds();
        for (var i = 0; i < ids.size(); i += 1) {
            var entry = cached[ids[i]];
            var index = _menu.findItemById("e:" + ids[i]);
            var item = index >= 0 ? _menu.getItem(index) : null;
            if (entry instanceof Dictionary && item != null) {
                item.setLabel(entry["n"]);
                item.setSubLabel(entry["s"]);
                _menu.updateItem(item, index);
            }
        }
        setSubLabelById("focus", FocusMenu.current());
        WatchUi.requestUpdate();
    }

    private function setSubLabelById(id as String, text as String) as Void {
        var index = _menu.findItemById(id);
        var item = index >= 0 ? _menu.getItem(index) : null;
        if (item != null) {
            item.setSubLabel(text);
            _menu.updateItem(item, index);
        }
    }

    function onSelect(item as WatchUi.MenuItem) as Void {
        var id = item.getId();
        if (!(id instanceof String)) {
            return;
        }
        if (id.equals("none")) {
            return;
        }
        if (id.equals("focus")) {
            WatchUi.pushView(FocusMenu.build(), new FocusDelegate(), WatchUi.SLIDE_LEFT);
            return;
        }
        if (id.equals("alerts")) {
            if (AlertLog.count() > 0) {
                WatchUi.pushView(AlertsMenu.build(), new AlertsDelegate(), WatchUi.SLIDE_LEFT);
            }
            return;
        }
        if (id.substring(0, 2).equals("e:")) {
            item.setSubLabel(WatchUi.loadResource(Rez.Strings.Loading));
            WatchUi.requestUpdate();
            refresh();
            return;
        }
        if (id.substring(0, 2).equals("s:")) {
            _runningItem = item;
            _runningIndex = _menu.findItemById(id);
            item.setSubLabel(WatchUi.loadResource(Rez.Strings.Loading));
            WatchUi.requestUpdate();
            _runner = new ScriptRunner(method(:onScriptDone));
            _runner.run(id.substring(2, id.length()));
        }
    }

    function onScriptDone(ok as Boolean) as Void {
        if (_runningItem != null && _runningIndex >= 0) {
            var text = ok ? Rez.Strings.Sent : Rez.Strings.Failed;
            _runningItem.setSubLabel(WatchUi.loadResource(text));
            _menu.updateItem(_runningItem, _runningIndex);
            WatchUi.requestUpdate();
        }
        _runningItem = null;
        _runningIndex = -1;
    }
}
