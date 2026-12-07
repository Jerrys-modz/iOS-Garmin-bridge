import Toybox.Application;
import Toybox.Lang;

// Reads the user's settings. Used by the app, the glance and the background
// service, so it carries the background annotation.
(:background :glance)
module HaConfig {
    function getString(key as String) as String {
        var value = Application.Properties.getValue(key);
        if (value instanceof String) {
            return value;
        }
        return "";
    }

    function baseUrl() as String {
        var url = trim(getString("haUrl"));
        // Drop a trailing slash so paths can be appended safely.
        while (url.length() > 0 && url.substring(url.length() - 1, url.length()).equals("/")) {
            url = url.substring(0, url.length() - 1);
        }
        return url;
    }

    function token() as String {
        return trim(getString("haToken"));
    }

    function isConfigured() as Boolean {
        return baseUrl().length() > 0 && token().length() > 0;
    }

    function entityIds() as Array<String> {
        return splitList(getString("entities"));
    }

    // The configured entities plus the Focus helper, so the Focus row always has a state.
    function fetchIds() as Array<String> {
        var ids = entityIds();
        for (var i = 0; i < ids.size(); i += 1) {
            if (ids[i].equals(FOCUS_ENTITY)) {
                return ids;
            }
        }
        ids.add(FOCUS_ENTITY);
        return ids;
    }

    function scriptIds() as Array<String> {
        return splitList(getString("scripts"));
    }

    function splitList(csv as String) as Array<String> {
        return splitOn(csv, ",");
    }

    function splitOn(text as String, separator as String) as Array<String> {
        var out = [] as Array<String>;
        var rest = text;
        while (rest.length() > 0) {
            var comma = rest.find(separator);
            var part = rest;
            if (comma != null) {
                part = rest.substring(0, comma);
                rest = rest.substring(comma + separator.length(), rest.length());
            } else {
                rest = "";
            }
            part = trim(part);
            if (part.length() > 0) {
                out.add(part);
            }
        }
        return out;
    }

    function trim(text as String) as String {
        var chars = text.toCharArray();
        var start = 0;
        var end = chars.size();
        while (start < end && chars[start] == ' ') {
            start += 1;
        }
        while (end > start && chars[end - 1] == ' ') {
            end -= 1;
        }
        return text.substring(start, end);
    }
}
