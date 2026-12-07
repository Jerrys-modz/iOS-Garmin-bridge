# Focus sync (workstream C)

The watch's own Do Not Disturb cannot be set by an app, so this syncs at the notification level through Home Assistant.

## First test (no code)

Turn on each Focus on the iPhone and send test messages to confirm which ones reach the watch.

## iPhone to Home Assistant

1. In Home Assistant create an `input_select.iphone_focus` helper with options `Off, Do Not Disturb, Sleep, Work, Personal, Driving`.
2. In Shortcuts, add one personal automation per Focus: when it turns on, call the Home Assistant action "Call service" `input_select.select_option` with that option; when it turns off, select `Off`. Sleep Focus works as a trigger on iOS 26 and later.

## Home Assistant to iPhone

1. Send a notification to the companion app with the title `focus:Sleep:on` or `focus:Sleep:off` (see `src/domain/focus.ts`).
2. A Shortcut triggered by that notification title turns the Focus on or off.
3. Example automation: start Sleep Focus when Garmin reports you asleep, using the sleep data SparkyFitness already pulls.

## Watch

The Connect IQ app has a **Focus** row at the top of its list. It shows the helper's state, and selecting it lists the five Focus modes and Turn off. It cannot touch system Do Not Disturb, so picking one fires the Home Assistant event `garmin_bridge_focus` (`mode`, `on`) and an automation turns that into the command notification above:

```yaml
automation:
  - alias: Watch asks for a Focus change
    trigger:
      - platform: event
        event_type: garmin_bridge_focus
    action:
      - service: notify.mobile_app_<your_iphone>
        data:
          title: "focus:{{ trigger.event.data.mode }}:{{ 'on' if trigger.event.data.on else 'off' }}"
          message: Focus change from the watch
```

The iPhone's Shortcut automation then switches the Focus and, because the Focus changed, the iPhone-to-Home-Assistant automation above updates `input_select.iphone_focus`. The watch shows the new Focus the next time it refreshes (on open, on select, and every five minutes in the background). "Turn off" turns off the Focus the helper currently reports.

As a fallback use Garmin's "Do Not Disturb during sleep" schedule and keep the iOS Focus as the main filter.
