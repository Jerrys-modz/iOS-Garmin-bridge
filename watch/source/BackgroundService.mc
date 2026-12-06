import Toybox.Background;
import Toybox.Lang;
import Toybox.System;

// Runs on the temporal event (every 5 minutes at best), refreshes entity
// states and passes them to the app through Background.exit.
(:background)
class BackgroundService extends System.ServiceDelegate {
    private var _fetcher as StateFetcher or Null;

    function initialize() {
        ServiceDelegate.initialize();
    }

    function onTemporalEvent() as Void {
        if (!HaConfig.isConfigured()) {
            Background.exit(null);
            return;
        }
        _fetcher = new StateFetcher(HaConfig.entityIds(), method(:onDone));
        _fetcher.start();
    }

    function onDone(results as Dictionary) as Void {
        Background.exit(results);
    }
}
