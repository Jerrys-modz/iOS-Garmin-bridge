import Toybox.Application;
import Toybox.Background;
import Toybox.Lang;
import Toybox.System;
import Toybox.Time;
import Toybox.WatchUi;

const STORE_STATES = "states";
const STORE_UPDATED = "updated";

// Stores a fresh set of states for the glance and the main view.
(:background :glance)
function saveStates(results as Dictionary) as Void {
    Application.Storage.setValue(STORE_STATES, results);
    Application.Storage.setValue(STORE_UPDATED, Time.now().value());
}

(:background :glance)
class BridgeApp extends Application.AppBase {
    private var _delegate as MainDelegate or Null;

    function initialize() {
        AppBase.initialize();
    }

    // onStart also runs in the glance and background processes, where PhoneMessages and the views
    // do not exist, so only code that every process can reach goes here.
    function onStart(state as Dictionary or Null) as Void {
        registerBackground();
    }

    function onSettingsChanged() as Void {
        registerBackground();
        if (_delegate != null) {
            _delegate.refresh();
        }
    }

    // The floor for temporal events is 5 minutes.
    private function registerBackground() as Void {
        if (HaConfig.isConfigured()) {
            Background.registerForTemporalEvent(new Time.Duration(5 * 60));
        } else {
            Background.deleteTemporalEvent();
        }
    }

    function getInitialView() as [Views] or [Views, InputDelegates] {
        PhoneMessages.register();
        var view = MainMenu.build();
        _delegate = new MainDelegate(view);
        _delegate.refresh();
        return [view, _delegate];
    }

    function getGlanceView() as [GlanceView] or [GlanceView, GlanceViewDelegate] or Null {
        return [new BridgeGlance()];
    }

    function getServiceDelegate() as [System.ServiceDelegate] {
        return [new BackgroundService()];
    }

    function onBackgroundData(data as Application.PersistableType) as Void {
        if (data instanceof Dictionary) {
            saveStates(data);
            if (_delegate != null) {
                _delegate.showStates();
            }
            WatchUi.requestUpdate();
        }
    }
}
