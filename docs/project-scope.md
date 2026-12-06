# Apple–Garmin Bridge: Project Scope

Dec 6, 2026 · @Jerry

## Summary

Build two bridges: a health-data bridge inside SparkyFitness (the part nobody has solved well) and a Home Assistant alert bridge to Garmin watches (a separate iOS plus Connect IQ project). Start with the Sparky write path, because it reuses services already running.

- **Workstream A, health data:** Apple Health workouts and weight go to Garmin Connect as FIT files; metrics Garmin withholds from Apple Health (SpO2, HRV) go back into HealthKit.
- **Workstream B, phone bridge:** iPhone notifications to a Garmin watch are read-only on iOS in the US. A Connect IQ app plus an iOS companion adds a second channel for filtered alerts, canned replies and Home Assistant events.
- **Why not one app:** the two halves share no code. A is server-side Python and TypeScript; B is Monkey C plus Swift.
- **Biggest risk:** Garmin's upload auth is unofficial and has broken before. Official Personal API keys are read-only.

## Landscape

Garmin to Apple Health is built in but one-way and partial; Apple Health to Garmin has no official path, and notifications on iPhone are read-only outside the EU.

**Existing tools and projects**

| Project | Direction | Covers | Gap |
| --- | --- | --- | --- |
| Garmin Connect iOS app | Garmin to Apple Health | Steps, workouts, sleep (curated) | One-way; syncs only with the app open; no SpO2 or HRV |
| [WeightSyncr](https://apps.apple.com/app/id6503087830) | Apple Health to Garmin | Weight only | Paid auto-sync; closed source |
| [HealthFit](https://apps.apple.com/us/app/healthfit/id1202650514) | Apple Health to FIT files | Workouts | Paid; manual hop to Garmin |
| [GarSync](https://apps.apple.com/app/id6476878854) | Both | 35+ platforms | Closed source; third party holds Garmin login |
| [python-garminconnect](https://github.com/cyberjunky/python-garminconnect) | Garmin API (unofficial) | Read, upload FIT, weight | Mobile-SSO auth has changed once already |
| [mbirth/garminspo2applehealth](https://github.com/mbirth/garminspo2applehealth) | Garmin to Apple Health | SpO2 only | Single metric |
| [droustchev/garmin\_weight\_sync](https://github.com/droustchev/garmin_weight_sync) | Withings to Garmin | Weight | Not HealthKit |
| [larcho/Fit-to-HK](https://github.com/larcho/Fit-to-HK) | FIT to HealthKit | Workouts | Older, narrow |
| [fit-file-faker](https://pypi.org/p/fit-file-faker), [hevy2garmin](https://pypi.org/project/hevy2garmin/), [peloton-to-garmin](https://github.com/mattaeus-isenberg/peloton-to-garmin) | Other app to Garmin | FIT generation and upload | Patterns to borrow, not HealthKit |
| [Garmin Connect IQ iOS SDK](https://github.com/garmin/connectiq-companion-app-sdk-ios) | Phone to watch app | Custom data channel | Needs Garmin Connect Mobile running |
| [WearBridge](https://github.com/k97/WearBridge) | iPhone to Wear OS | ANCS notification mirroring | Wear OS, not Garmin |

**Garmin API status (as of 2026-12-06).** The Connect Developer Program was closed to new applicants from March 2026 and [reopened on October 21](https://idevice.com/garmin-reopens-its-connect-api-with-free-personal-keys-and-a-fee-for-big-apps.md) with Personal, Starter and Enterprise tiers. The [Personal API](https://developer.garmin.com/gc-developer-program/personal/personal-faq/) gives a self-generated key for your own data, pull only, activity data as JSON and FIT plus health data as JSON. The Training and Courses APIs, which push content to Garmin, sit in the business tiers.

**iPhone notifications.** Garmin watches read iOS notifications through ANCS: no replies, no actions. Apple's [notification forwarding and proximity pairing](https://macrumors.com/2026/05/11/ios-26-5-eu-third-party-wearable-changes) shipped in iOS 26.5, but for the EU only, and to one wearable at a time.

## Workstream A: health data bridge in SparkyFitness

Sparky already holds most of the pieces; the missing ones are a Garmin upload route, a FIT encoder and a sync loop. Findings below come from a shallow clone of the [CodeWithCJ/SparkyFitness](https://github.com/CodeWithCJ/SparkyFitness) repo (2026-12-06).

**What exists**

| Piece | Where | State |
| --- | --- | --- |
| Garmin service | `SparkyFitnessGarmin/` (FastAPI, `garminconnect` 0.3.20, `curl-cffi`) | Read-only: login, resume\_login, health\_and\_wellness, activities\_and\_workouts, nutrition\_diary. No upload route |
| FIT decoding | `SparkyFitnessServer/integrations/garminfit/` | Decode only |
| FIT SDK | `@garmin/fitsdk` in the server's package.json | Already a dependency; the SDK also ships an Encoder |
| HealthKit read | `SparkyFitnessMobile` (`@kingstinct/react-native-healthkit`) with background delivery per metric | Inbound sync works |
| HealthKit write | `src/WritebackMetrics.ts`, `services/healthkit/writeback.ts` | Nutrition, hydration, exercise, VO2 max and body metrics, opt-in |
| Provider framework | `SparkyFitnessServer/integrations/` (Garmin, Hevy, Strava, Withings, Oura and more) | Pattern to copy |

**What to build**

1. **Garmin upload route** (`POST /data/upload_activity`, `POST /data/weight`) in the Garmin service. python-garminconnect already supports activity upload and weigh-in calls, so this is wiring plus error handling for 409 duplicates and rate limits.
2. **FIT export** in the server: turn a stored Sparky exercise entry (the Apple Watch workouts arrive via HealthKit) into a FIT file with `@garmin/fitsdk`'s Encoder. Include sport, start time, duration, distance, calories, per-second heart rate and GPS where the entry has them.
3. **Outbound sync job**: a per-user setting ("Push Apple Health workouts and weight to Garmin") with a ledger table of what was sent, so retries and backfills do not duplicate. Source filter: only entries whose source is HealthKit, never entries that came from Garmin itself, or activities loop back.
4. **Gap filler (Garmin to HealthKit)**: Sparky already pulls Garmin data through its service, so SpO2 and HRV only need a writeback entry in `WritebackMetrics.ts` and a HealthKit writer in the iOS module. Resting HR, respiration and body battery have no HealthKit type, so skip them.
5. **UI**: a Garmin card under Settings with the toggles, last-sync status and a manual backfill by date range.

**Scope cuts**

- No sleep, stress or Body Battery to Garmin: Garmin Connect has no import path for them.
- Weight and body composition go through the weigh-in call; blood pressure is a later add.
- Strength sets and reps need a different FIT message set; leave for a second phase.

## Workstream B: watch alerts and Home Assistant bridge

Stock iPhone notifications on a Garmin watch cannot be replaced or extended in the US, so this workstream adds a second channel next to them, in three stages that each ship something usable.

**Stage B1: Connect IQ app only, no iOS app.** A watch app, glance and widget written in Monkey C that calls the Home Assistant REST API through the phone's connection (`Communications.makeWebRequest`, relayed by Garmin Connect Mobile). It shows a short list of states (doors, alarm, cat feeders, vacuum) and fires HA scripts with one button. It polls: on glance open and on a background timer, with a floor of about 5 minutes. HA needs to be reachable from the phone, through Nabu Casa, Tailscale or your existing public route.

**Stage B2: iOS companion for push and replies.** A small Swift app using [Garmin's Connect IQ iOS SDK](https://github.com/garmin/connectiq-companion-app-sdk-ios) for a two-way message channel with the watch app ([working example](https://github.com/MatyasKriz/ios-connect-iq-comms)).

- Phone to watch: HA events delivered by a silent push or a long-lived connection while the app is alive; filtered or rewritten notifications.
- Watch to phone: canned replies handed to a Shortcuts action, and HA actions.
- Constraint: iOS suspends background apps, so push is best effort until a persistent mechanism is proven on a device.

**Stage B3: richer notification handling (research only).** Explore Apple's accessory notification framework, which a Garmin forum poster has started probing, and watch for any non-EU rollout of notification forwarding. Nothing here is committed.

**What it cannot do**

- Intercept or suppress the stock iOS notification feed.
- Send an iMessage without a tap on the phone; iOS blocks silent sends.
- Run without Garmin Connect Mobile on the phone.

**Sources to reuse:** the [HA REST API](https://developers.home-assistant.io/docs/api/rest/), your existing HA stack, and the OpenVitals Garmin notification port of Gadgetbridge's GNCS code for protocol reference.

## Workstream C: Focus mode sync

Focus can be linked in both directions through Home Assistant, but the watch's own Do Not Disturb cannot be set by an app, so the sync stops at the notification level.

**What works today**

- iPhone Focus already gates notifications before they reach the watch. Garmin's forum guidance is that when [DND is on, both the phone and the Garmin stay quiet](https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-mobile-andriod/405820/bug-sync-dnd-do-not-disturb-mode-between-android-and-garmin-device-settings/1999619) for the notifications DND filters.
- Garmin has its own [Focus Modes](https://www8.garmin.com/manuals/webhelp/GUID-025D75CF-3445-49E1-8D81-1AA74AB4E00F/EN-US/GUID-DF71C212-09EF-431B-87E9-40DEBD0C41A6.html) (sleep, activity, custom) with their own schedules; the two systems do not talk to each other on iPhone.

**What blocks a true two-way sync**

- Connect IQ apps cannot turn watch DND on or off; the request is logged as an [acknowledged feature suggestion](https://forums.garmin.com/developer/connect-iq/i/bug-reports/feature-suggestion-allow-apps-to-control-dnd-mode-or-to-set-custom-schedules) (CIQQA-3782).
- The Garmin Connect Android app added a "Follow Do Not Disturb" toggle in version 5.22; no iOS equivalent is documented.
- A 2021 Apple thread reports that custom Focus modes (not plain DND) suppressed all notifications on Garmin and Fitbit watches, even allowed ones. It is old, so it needs a retest on current iOS.

**Plan**

1. **iPhone to Home Assistant:** a Shortcuts automation per Focus (Do Not Disturb, Sleep, Work, Personal, Driving) sets an HA helper, as in [Derek Seaman's guide](https://www.derekseaman.com/2026/07/home-assistant-ios-focus-mode-automations-2027-edition.html). Sleep Focus works as an automation trigger on iOS 26 and later.
2. **Home Assistant to iPhone:** an HA notification with a keyword title runs a Shortcut that turns a Focus on or off ([same author's method](https://www.derekseaman.com/?p=23421)). Use it to start Sleep Focus when Garmin reports you asleep, using the sleep data Sparky already pulls.
3. **Home Assistant to watch:** the Connect IQ app from B1 shows the current Focus and can silence its own alerts to match. It cannot touch the system DND.
4. **Fallback for watch DND:** rely on Garmin's "Do Not Disturb during sleep" schedule, and keep the iOS Focus as the main filter, since it blocks notifications before they reach the watch.

**First test (30 minutes, no code):** turn on each Focus on the iPhone and send test messages to confirm which ones reach the watch.

## Architecture

&#91;embedded content: system architecture · 3 columns, 4 new pieces\]

Workout and weight data flow from HealthKit through the Sparky server and Garmin service to Garmin Connect, and SpO2 and HRV flow back the same way. Home Assistant is the hub for Focus state, Garmin sleep state and watch alerts; Shortcuts and the Connect IQ apps are its only phone and watch endpoints.

## Risks and constraints

The largest risk is Garmin's unofficial upload auth; everything else has a workable fallback.

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Garmin changes or blocks the mobile SSO flow (it has already broken the older garth login, and forum users report TLS fingerprinting) | High | Workstream A upload stops | Track python-garminconnect releases; keep the FIT export as a manual download; make upload a toggle that fails soft |
| Garmin ToS or account action for unofficial access | Low to medium | Account risk | Personal use only, low request rate, no credential sharing; do not publish as a hosted service |
| Duplicate or looping activities between Garmin and HealthKit | Medium | Corrupt history | Source filter, sent-ledger table, hash on start time plus duration |
| HealthKit background delivery is throttled by iOS | Medium | Delayed sync | Sync on app open and on the existing background task; accept minutes to hours of lag |
| FIT file rejected or shown wrong in Garmin Connect | Medium | Bad activities | Test with a handful of workout types first; validate with the FIT SDK decoder before upload |
| Connect IQ app limits (memory, polling floor, store review) | Medium | Workstream B scope | Sideload during development; keep B1 small; skip store submission until stable |
| iOS companion cannot keep a live link to the watch | High | No true push in B2 | Treat push as best effort; B1 polling remains the baseline |
| Garmin keeps the Personal API read-only | Certain | No official write path | Plan for the unofficial route; revisit if the business tiers open to individuals |

**Constraints.** The Personal API key is for personal use only and not for apps serving multiple users. Notification forwarding exists only in the EU. Sleep, stress and Body Battery cannot be imported into Garmin Connect.

## Roadmap

Five phases, A first. Effort is rough part-time estimates for one developer, and each phase ends with something you can use.

| Phase | Deliverable | Effort | Gate to continue |
| --- | --- | --- | --- |
| A0 Spike | Script: take one Apple Watch workout from Sparky's database, encode FIT, upload to Garmin with python-garminconnect | 1 weekend | Activity appears in Garmin Connect with correct HR and distance |
| A1 Upload service | Upload and weigh-in routes in `SparkyFitnessGarmin`, server FIT export, sent-ledger table | 1 to 2 weeks | 20 mixed workouts and 30 weigh-ins sync with zero duplicates |
| A2 Auto sync and UI | Per-user toggles, backfill by date range, status card, error surfacing | 1 week | Runs unattended for 7 days |
| A3 Gap filler | SpO2 and HRV from Garmin written to HealthKit, as new writeback metrics | 3 to 5 days | Values match Garmin Connect for a week |
| B1 Watch app | Connect IQ app that reads Home Assistant states and triggers scripts | 1 to 2 weeks | Used daily for a week; battery impact acceptable |
| B2 iOS companion | Two-way channel, canned replies, best-effort push | 2 to 4 weeks | Push arrives within a minute at least 80% of the time on a real device |
| B3 Research | Notification framework and non-EU forwarding watch | Ongoing | Only if Apple or Garmin opens a path |

**Upstreaming.** Offer A1 to A3 to the CodeWithCJ/SparkyFitness maintainers as a feature PR once the spike works; keep B in its own repository.

## Open questions

- [ ] Which Garmin watch model do you have? It decides Connect IQ support, memory limits and which Focus Modes exist.
- [ ] Do you use an Apple Watch for workouts alongside the Garmin, or only the Garmin plus iPhone data (weight, manual logs)? This sets how much Workstream A has to push.
- [ ] Is Home Assistant reachable from your phone away from home (Nabu Casa, Tailscale, public route)? Stage B1 depends on it.
- [ ] Upstream to CodeWithCJ/SparkyFitness as a PR, or keep A as a private fork or sidecar?
- [ ] Is a free Apple developer account enough, or do you want TestFlight for the iOS companion (paid account)? Free accounts expire sideloaded builds every 7 days.
- [ ] Which Focus modes matter most (Sleep, Work, Driving)? Start the Focus tests with those.
- [ ] Accept the Garmin unofficial-API risk for write access, or hold A1 until Garmin offers an official write path?

**Repo checks still to do:** confirm Sparky's HealthKit background delivery fires for workouts (not only quantity types), and how the server stores per-second heart rate and GPS on exercise entries, because FIT export quality depends on both.
