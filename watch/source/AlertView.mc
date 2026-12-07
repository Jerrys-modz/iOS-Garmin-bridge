import Toybox.Attention;
import Toybox.Communications;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.WatchUi;

// Shows an alert sent by the phone app: title, body, and (on select) the canned replies.
class AlertView extends WatchUi.View {
    // How the alert gets the person's attention.
    enum { SILENT, NORMAL, HIGH }

    private var _title as String;
    private var _body as String;
    private var _hint as String;
    private var _level as Number;

    function initialize(title as String, body as String, hasReplies as Boolean, level as Number) {
        View.initialize();
        _title = title;
        _body = body;
        _level = level;
        _hint = hasReplies ? WatchUi.loadResource(Rez.Strings.SelectToReply) as String : "";
    }

    function onShow() as Void {
        if (_level == SILENT) {
            return;
        }
        if (_level == HIGH && Attention has :backlight) {
            Attention.backlight(true);
        }
        if (Attention has :vibrate) {
            if (_level == HIGH) {
                Attention.vibrate([
                    new Attention.VibeProfile(100, 500),
                    new Attention.VibeProfile(0, 150),
                    new Attention.VibeProfile(100, 500)
                ]);
            } else {
                Attention.vibrate([new Attention.VibeProfile(75, 300)]);
            }
        }
    }

    function onUpdate(dc as Graphics.Dc) as Void {
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_BLACK);
        dc.clear();
        var w = dc.getWidth();
        var h = dc.getHeight();
        dc.setColor(_level == HIGH ? Graphics.COLOR_RED : Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(w / 2, h * 0.12, Graphics.FONT_SMALL, _title, Graphics.TEXT_JUSTIFY_CENTER);
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        var area = new WatchUi.TextArea({
            :text => _body,
            :color => Graphics.COLOR_WHITE,
            :font => [Graphics.FONT_SMALL, Graphics.FONT_TINY, Graphics.FONT_XTINY],
            :locX => w * 0.1,
            :locY => h * 0.3,
            :width => w * 0.8,
            :height => h * 0.45
        });
        area.draw(dc);
        dc.setColor(Graphics.COLOR_LT_GRAY, Graphics.COLOR_TRANSPARENT);
        dc.drawText(w / 2, h * 0.82, Graphics.FONT_XTINY, _hint, Graphics.TEXT_JUSTIFY_CENTER);
    }
}

class AlertDelegate extends WatchUi.BehaviorDelegate {
    private var _replies as Array<String>;

    function initialize(replies as Array<String>) {
        BehaviorDelegate.initialize();
        _replies = replies;
    }

    function onSelect() as Boolean {
        if (_replies.size() == 0) {
            return false;
        }
        var menu = new WatchUi.Menu2({ :title => WatchUi.loadResource(Rez.Strings.Reply) });
        for (var i = 0; i < _replies.size(); i += 1) {
            menu.addItem(new WatchUi.MenuItem(_replies[i], null, i.toString(), null));
        }
        WatchUi.pushView(menu, new ReplyDelegate(), WatchUi.SLIDE_LEFT);
        return true;
    }

    function onBack() as Boolean {
        WatchUi.popView(WatchUi.SLIDE_DOWN);
        return true;
    }
}

// Sends the index of the chosen reply back to the phone app.
class ReplyDelegate extends WatchUi.Menu2InputDelegate {
    function initialize() {
        Menu2InputDelegate.initialize();
    }

    function onSelect(item as WatchUi.MenuItem) as Void {
        Communications.transmit({ "t" => "reply", "id" => item.getId() }, null, new PhoneSendListener());
        // Back to the main list: pop the reply menu and the alert.
        WatchUi.popView(WatchUi.SLIDE_IMMEDIATE);
        WatchUi.popView(WatchUi.SLIDE_DOWN);
    }
}

class PhoneSendListener extends Communications.ConnectionListener {
    function initialize() {
        ConnectionListener.initialize();
    }

    function onComplete() as Void {
    }

    function onError() as Void {
    }
}
