import Toybox.Application;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Time;
import Toybox.WatchUi;

// Glance: the app name plus the first two cached states and how old they are.
// Glances cannot make web requests, so this only shows what the background
// service or the last app open stored.
(:glance)
class BridgeGlance extends WatchUi.GlanceView {
    function initialize() {
        GlanceView.initialize();
    }

    function onUpdate(dc as Graphics.Dc) as Void {
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.clear();

        var title = WatchUi.loadResource(Rez.Strings.AppName);
        var line = WatchUi.loadResource(Rez.Strings.NotConfigured);

        if (HaConfig.isConfigured()) {
            line = summary();
        }

        var height = dc.getHeight();
        dc.drawText(0, height * 0.15, Graphics.FONT_GLANCE, title, Graphics.TEXT_JUSTIFY_LEFT);
        dc.drawText(0, height * 0.55, Graphics.FONT_GLANCE, line, Graphics.TEXT_JUSTIFY_LEFT);
    }

    private function summary() as String {
        var cached = Application.Storage.getValue(STORE_STATES);
        var ids = HaConfig.entityIds();
        if (!(cached instanceof Dictionary) || ids.size() == 0) {
            return "--";
        }
        var text = "";
        for (var i = 0; i < ids.size() && i < 2; i += 1) {
            var entry = cached[ids[i]];
            if (entry instanceof Dictionary) {
                if (text.length() > 0) {
                    text += " | ";
                }
                text += entry["s"];
            }
        }
        var updated = Application.Storage.getValue(STORE_UPDATED);
        if (updated instanceof Number) {
            var minutes = (Time.now().value() - updated) / 60;
            text += " (" + minutes + "m)";
        }
        return text;
    }
}
