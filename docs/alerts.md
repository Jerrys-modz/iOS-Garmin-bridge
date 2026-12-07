# Alerts, replies and scripts

## Home Assistant to watch

Fire the `garmin_bridge_alert` event while the phone app is running:

```yaml
automation:
  - alias: Front door open alert
    trigger:
      - platform: state
        entity_id: binary_sensor.front_door
        to: "on"
    action:
      - event: garmin_bridge_alert
        event_data:
          title: Front door
          message: Opened just now
          replies: true   # attach the canned replies from the app settings
          priority: high  # optional: long double vibration, lit screen, red title
          tag: front_door # optional: a newer alert with the same tag replaces the older one in the history
```

The phone app holds a websocket to Home Assistant, turns the event into a watch message (title cut to 24 characters, body to 120) and sends it over Connect IQ. The watch vibrates and shows it; Select opens the replies.

## Alert history

The watch keeps the last ten alerts (newest first, one per tag) in its **Alerts** row, so a missed alert is still there. Selecting one reopens it silently, without replies.

## Watch to phone

- A reply sends its index. The phone looks up the text and opens `shortcuts://run-shortcut` with your reply Shortcut and the text as input. iOS opens the Shortcuts app; it cannot send a message silently.
- Scripts tapped on the watch run directly against Home Assistant from the watch. A script message sent through the phone only runs if the script is listed in the app settings.
