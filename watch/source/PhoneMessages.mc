import Toybox.Communications;
import Toybox.Lang;
import Toybox.WatchUi;

// Handles messages from the phone app (see src/domain/watchMessage.ts for the format).
module PhoneMessages {
    function register() as Void {
        Communications.registerForPhoneAppMessages(new Method(PhoneMessages, :onMessage));
    }

    function onMessage(message as Communications.PhoneAppMessage) as Void {
        var data = message.data;
        if (!(data instanceof Dictionary)) {
            return;
        }
        if (!"alert".equals(data["t"])) {
            return;
        }
        var title = data["title"] instanceof String ? data["title"] : "";
        var body = data["body"] instanceof String ? data["body"] : "";
        var replies = [] as Array<String>;
        if (data["r"] instanceof String) {
            replies = HaConfig.splitOn(data["r"], "|");
        }
        var tag = data["g"] instanceof String ? data["g"] : "";
        var high = "h".equals(data["p"]);
        AlertLog.add(title, body, tag, high);
        var level = high ? AlertView.HIGH : AlertView.NORMAL;
        WatchUi.pushView(new AlertView(title, body, replies.size() > 0, level), new AlertDelegate(replies), WatchUi.SLIDE_UP);
    }
}
