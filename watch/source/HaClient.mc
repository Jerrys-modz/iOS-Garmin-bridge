import Toybox.Communications;
import Toybox.Lang;

// Fetches the state of each configured entity, one request at a time (the
// watch allows few concurrent web requests), then hands the results to a
// callback as { entity_id => { "n" => friendly name, "s" => state } }.
(:background)
class StateFetcher {
    private var _ids as Array<String>;
    private var _index as Number = 0;
    private var _results as Dictionary = {};
    private var _done as Method(results as Dictionary) as Void;

    function initialize(ids as Array<String>, done as Method(results as Dictionary) as Void) {
        _ids = ids;
        _done = done;
    }

    function start() as Void {
        fetchNext();
    }

    private function fetchNext() as Void {
        if (_index >= _ids.size()) {
            _done.invoke(_results);
            return;
        }
        var options = {
            :method => Communications.HTTP_REQUEST_METHOD_GET,
            :headers => {
                "Authorization" => "Bearer " + HaConfig.token()
            },
            :responseType => Communications.HTTP_RESPONSE_CONTENT_TYPE_JSON
        };
        Communications.makeWebRequest(
            HaConfig.baseUrl() + "/api/states/" + _ids[_index],
            null,
            options,
            method(:onState)
        );
    }

    function onState(code as Number, data as Dictionary or String or Null) as Void {
        var id = _ids[_index];
        if (code == 200 && data instanceof Dictionary) {
            var name = id;
            var attributes = data["attributes"];
            if (attributes instanceof Dictionary && attributes["friendly_name"] instanceof String) {
                name = attributes["friendly_name"];
            }
            _results[id] = { "n" => name, "s" => data["state"] };
        } else {
            _results[id] = { "n" => id, "s" => "err " + code };
        }
        _index += 1;
        fetchNext();
    }
}

// Calls script.turn_on for one script entity. The reply body is ignored.
(:background)
class ScriptRunner {
    private var _done as Method(ok as Boolean) as Void;

    function initialize(done as Method(ok as Boolean) as Void) {
        _done = done;
    }

    function run(scriptEntityId as String) as Void {
        var options = {
            :method => Communications.HTTP_REQUEST_METHOD_POST,
            :headers => {
                "Authorization" => "Bearer " + HaConfig.token(),
                "Content-Type" => Communications.REQUEST_CONTENT_TYPE_JSON
            },
            :responseType => Communications.HTTP_RESPONSE_CONTENT_TYPE_TEXT_PLAIN
        };
        Communications.makeWebRequest(
            HaConfig.baseUrl() + "/api/services/script/turn_on",
            { "entity_id" => scriptEntityId },
            options,
            method(:onResult)
        );
    }

    function onResult(code as Number, data as Dictionary or String or Null) as Void {
        _done.invoke(code == 200);
    }
}

// Fires a Home Assistant event (POST /api/events/<name>) with a data payload. The reply body is
// ignored.
(:background)
class EventFirer {
    private var _done as Method(ok as Boolean) as Void;

    function initialize(done as Method(ok as Boolean) as Void) {
        _done = done;
    }

    function fire(name as String, data as Dictionary) as Void {
        var options = {
            :method => Communications.HTTP_REQUEST_METHOD_POST,
            :headers => {
                "Authorization" => "Bearer " + HaConfig.token(),
                "Content-Type" => Communications.REQUEST_CONTENT_TYPE_JSON
            },
            :responseType => Communications.HTTP_RESPONSE_CONTENT_TYPE_TEXT_PLAIN
        };
        Communications.makeWebRequest(
            HaConfig.baseUrl() + "/api/events/" + name,
            data,
            options,
            method(:onResult)
        );
    }

    function onResult(code as Number, data as Dictionary or String or Null) as Void {
        _done.invoke(code == 200);
    }
}
