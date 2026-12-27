# Forecasto v2: alerts before you leave (PRD)

Status: **released to everyone on 2026-12-27.** Decisions marked **Decided** came from the planning conversation. The rest is the plan as written before the build; where it differs, "As released" below is right.

## As released
- Built: schedule-based alerts, opt-in card, Settings controls, first-name switch, delete on turn-off, "useful?" tap, test alert button, daily totals, kill switch with its own admin secret, per-run send cap.
- Timer: cron-job.org every 10 minutes. Storage: Upstash Redis.
- Not built from the plan: the "Next alert check" line in Settings, and a cap on new records per IP (requests are rate limited).
- Release came after one real trip alert on one phone, a shorter soak than planned. Push on a second platform was not separately confirmed here.
- To watch: with the 15-minute lead and a 10-minute timer, a late or missed run can deliver an alert close to departure.
- Success targets below are still unmeasured.

## Overview
v1 answers "what should I do about the weather?" when someone opens the app. v2 answers it before they have to ask. Forecasto sends a notification shortly before the user's usual leave time, and again before they head home, but only when the weather changes what they should do.

One line: **"Tell me before I leave, only if it matters."**

| Field | Value |
|---|---|
| Theme | Come to you: alerts before you leave |
| Builds on | v1 (live at forecasto-three.vercel.app): rules engine, onboarding times, travel modes, installable app |
| Platform | Web push from the installed app (Android, desktop, iPhone on iOS 16.4+ once added to the home screen) |
| Accounts | None. Still no sign-in |

## Why this, why now
The goal is a daily habit and daily active users. Today the habit depends on people remembering to open the app. A well-timed alert moves the moment of use from "when I think of it" to "when it matters", and it is the one feature that can bring someone back on a day they would not have opened the app.

## Goals, non-goals and success metrics
Goals, in priority order
1. Send each opted-in user a useful warning at the right time, and stay silent when the day is fine.
2. Keep the privacy promise: no live location, no accounts, store as little as possible, easy to delete.
3. Make alerts feel like the app: the same advice and wording the user would see on opening it.
4. Learn whether alerts are right, with a one-tap "useful?" signal.

Non-goals (v2)
- Live location or tracking. Alerts run on the schedule from onboarding. **Decided**
- Daily "all fine" briefs, or alerts when the forecast changes after the user has seen it. **Decided**: only when it matters.
- Several saved places, the in-app helpfulness rating, chat questions, activities and sensitivities (still v3 candidates).
- Email or SMS alerts.

Proposed success metrics (targets to confirm after a first week of data; none measured yet)

| Metric | Why | Proposed target |
|---|---|---|
| Opt-in rate: users who accept after seeing the prompt card | Is the ask well timed? | 25% or more |
| Permission denied rate | Are we asking too early? | Under 15% of those who tap Turn on |
| Alert open rate | Are alerts worth opening? | 35% or more |
| "Useful" rate on alerts | Are the rules right? | 80% or more |
| Alerts turned off within 14 days | Are we too noisy? | Under 15% |
| Weekly active days, alert users vs others | Does it build the habit? | Clearly higher, to track |

## Who it is for
The v1 commuter: leaves around the same time on weekdays, travels by metro, bike, car or on foot, and wants the decision made for them. Quiet days matter as much as noisy ones: if every alert is "all good", people switch them off.

## User flow
1. **Discover.** The first time the home screen shows a real warning (anything other than "looks fine"), a card appears under it: "Want this before you leave tomorrow? Turn on alerts." Not shown on easy days, not before the first warning, snoozed for 14 days after "Not now". **Decided**
2. **Install gate (iPhone only).** On an iPhone in Safari, notifications need the app on the home screen. The card changes to "Add Forecasto to your home screen to get alerts" with the existing install steps. Alerts are offered again once the app is opened from the home screen.
3. **Permission.** Tapping Turn on shows the browser's permission prompt. On allow, we save the subscription and confirm in the app ("Alerts on. We'll message you about 30 minutes before you leave at 8:00 AM"). On deny, we explain how to enable later and never re-prompt.
4. **Receive.** A notification arrives about 30 minutes before the leave time (and before the return time) on the user's chosen days, only if the verdict is not "looks fine".
5. **Act.** Tapping the notification opens the app on that trip, where a "Useful / Not useful" tap is shown. Where the platform supports it (expected on Android and desktop; iPhone web notifications probably do not, to verify in the spike), the same two buttons also appear on the notification itself.
6. **Manage.** Settings has an Alerts section: on/off, lead time, which trips (leave, return), and "Turn off and delete my data".

## Functional requirements

### Alert rules
- Evaluate the same rules engine as the app, with the user's saved times, days, travel modes and region thresholds, against fresh forecast data for their saved place.
- Send when the leave (or return) trip's verdict is anything other than "looks fine": rain or snow, cold, heat, strong gusts, poor air quality. Never for "looks fine". **Decided**
- At most one alert per trip per day. No follow-up if the forecast changes later.
- Skip days the user has not selected. Respect the user's time zone and daylight saving.
- Default lead time: 30 minutes before the trip time. Configurable: 15, 30 or 60 minutes.
- No "skip if the app was just opened" rule. **Decided**: it would need the server to track when each person opens the app, which adds stored data for little benefit. An alert that lands while someone is already looking is harmless.
- If the forecast cannot be fetched at send time, send nothing rather than guess.

### Alert content
- Title: the verdict in plain words. Body: the one-line reason, same wording as the app.
- Examples: "Maya, take the metro tonight. Rain from 5:40 PM." and "Maya, carry a jacket. It's 6° when you leave."
- Units and 12/24-hour time follow the user's settings.
- Alerts use the user's first name, as in the app. **Decided**. With no name set, the alert is neutral ("Take the metro tonight. Rain from 5:40 PM.").
- The notification never names a place. Because lock screens are visible to others, Settings has "Use my name in alerts" (on by default) so anyone can switch the name off.
- Tapping opens the app.

### Settings and control
- Turn alerts on or off any time, change lead time and trips.
- "Turn off and delete my data" removes the subscription and everything stored about it from our server, immediately.
- Resetting the app in Settings also deletes the server record.
- Changing leave/return times, days, modes, units or place in the app updates the server record.

### States and errors
- Permission denied: show a short note in Settings with how to re-enable in browser settings.
- Browser lacks push support: do not show the card at all.
- Subscription expired or revoked (the push service reports it gone): delete the record, and show the card again on the next warning.
- Offline when changing settings: save locally, sync when back online.

## Technical approach

### What the server stores (opt-in users only) **Decided**: schedule-based, no live location
| Item | Why |
|---|---|
| Push subscription (endpoint and keys) | To deliver the notification. This is also the only identifier. |
| Place, rounded to about 1 km, and its country | To fetch the right forecast and pick region thresholds |
| Leave and return times, selected days, time zone | To know when to send |
| Travel modes, units, lead time | To tailor the advice |
| First name (only if given in onboarding, and only while "Use my name in alerts" is on) | To address the alert personally |
| Last alert sent per trip per day | So nothing is sent twice |

Not stored: email, account, device details, location history, or anything from outside onboarding and settings. Retention: until the user turns alerts off or resets, or the subscription expires. The privacy page is updated to say this in plain words: "We store your rounded city, your schedule and your first name, never your movements."

### Components
1. **Service worker push handler**: shows the notification, handles taps and the two rating buttons.
2. **Subscribe and update endpoints**: validate input, allow only known push-service hosts, rate limit, store the record. No accounts: the subscription endpoint is the record's key.
3. **Scheduler**: runs every 5 minutes, finds users whose trip falls in the next lead-time window, fetches the forecast (cached per rounded place, so many users in one city cost one request), runs the engine, and sends if needed.
4. **Shared rules engine**: the engine is already plain TypeScript; the server reuses it so app and alerts never disagree.
5. **Storage**: a small Redis database. Decided: Upstash, free tier (500,000 commands a month, 256 MB, per Upstash's pricing page). Built as one index set plus one record per device: a scheduler run costs 3 commands (kill-switch flag, index, one batched read of all records) however many users there are, plus 2 per alert sent. At 10-minute runs that is about 13,000 commands a month before any alerts, against the 500,000 free allowance. Revisit past a few thousand users, when the batched read gets large.
6. **Analytics**: new allow-listed events (below).

### Constraints to check before committing
- **Scheduling. Decided: cron-job.org now, Vercel Pro later.** Vercel Hobby cron jobs run at most once a day. A free cron-job.org job calls the secret-protected endpoint every 10 minutes. GitHub Actions was tried first and dropped (2026-12-26): its scheduled runs came hours apart. Watch the job history during the soak and move to Vercel Pro if the free timer proves unreliable.
- **Forgiving timing.** An alert stays due from its target time until the trip starts, so a late or missed run delays it instead of losing it. The "last alert sent" record makes this safe.
- **Endpoint protection.** The scheduler endpoint requires a secret in a header, kept in server environment variables only, never in the repo and never sent to the browser.
- **iPhone:** web push only works from the installed home-screen app on iOS 16.4 or later. Part of the audience will not be reachable until they install.
- **Timing accuracy:** with a 10-minute timer, alerts arrive within about 10 minutes of target. Fine for "around 5:30 for a 6:00 leave"; not for exact-minute promises.
- **Push delivery is best effort.** Phones in battery saver may delay it. We should say "about" in the product copy.

### Analytics (allow-list additions, no personal data)
`alerts_card_shown`, `alerts_turn_on_tap`, `alerts_permission` (granted or denied), `alerts_enabled`, `alerts_disabled`, `alert_opened`, `alert_rated` (useful or not useful). Alerts sent are counted on the server, not by the browser.

## Risks and mitigations
| Risk | Mitigation |
|---|---|
| Too many alerts, so people switch them off | Silent on fine days; one per trip per day; lead time and trip toggles; watch the 14-day turn-off rate |
| Wrong advice delivered with more authority than in-app | Same engine as the app; the "useful?" tap; review "not useful" alerts weekly in the first month |
| Silence read as "broken" | Settings shows "Next alert check" and a "Send me a test alert" button; the privacy and help copy explains "no alert means fine" |
| Permission asked too early and denied for good | Ask only after the first real warning and after the user taps Turn on, never on load |
| iPhone users cannot get alerts | Clear install step in the card; measure how many are blocked by this |
| Privacy promise weakened | Opt-in only, minimal record, one-tap delete, plain privacy text, no live location |
| Abuse of the subscribe endpoint | Input validation, push-host allow-list, rate limiting, a cap on records per IP window |
| Scheduler cost or plan limits | Cache forecasts per rounded place; start with a free scheduler; revisit if usage grows |

## Rollout safeguards (proposed, because alerts go to everyone at once)
- **Kill switch:** a flag kept in Redis and set by calling the scheduler with `?pause=1` (and `?pause=0` to resume) using a separate admin secret the timer service never sees, so it takes effect on the next run with no deploy. (A plain environment variable would need a redeploy.)
- **Send cap:** a hard limit on alerts per user per day (two) and per run, so a bug cannot flood anyone.
- **Natural ramp:** the opt-in card only appears after a user's first real warning, so the audience grows gradually even with a full launch.
- **Own-device soak:** before release, the team's own phones run on real alerts for several days.
- **Watch list for week one:** turn-off rate, permission-denied rate, "not useful" taps and failed sends, reviewed daily.

## Milestones (proposal, no dates yet)
1. Decide scheduler and storage; spike one end-to-end test alert to a real phone, Android and iPhone.
2. Subscribe, update and delete endpoints; storage; privacy page text.
3. Alert rules, copy and the scheduler; test across time zones and daylight saving changes.
4. In-app: prompt card, install gate, Settings section, notification buttons.
5. Final QA on real devices (your own Android and iPhone, with a few days of real alerts), then release to everyone at once. **Decided**: no invite-only phase.

## Decisions taken
- Theme: alerts before you leave.
- Trigger: only when the verdict is not "looks fine".
- Timing: from onboarding times, not live location; default about 30 minutes before.
- Privacy: opt-in, schedule-based, minimal record, deletable; no tracking.
- Opt-in moment: a card after the first useful warning.
- Scope: alerts only, done well; includes the "useful?" signal on alerts.
- Storage: Upstash Redis, free tier.
- Days: alerts follow the days chosen in onboarding.
- Rollout: everyone at once, with a kill switch and send caps.
- Name: alerts address the user by first name, switchable off.
- Defaults: leave and return alerts both on, each can be switched off separately.
- Scheduler: cron-job.org every 10 minutes (changed 2026-12-26, after GitHub Actions ran hours late), Vercel Pro later if alerts take off or it proves unreliable.

## Open questions
1. ~~Scheduler: free or paid?~~ Decided: free external scheduler now, Vercel Pro later. Picked: cron-job.org.
2. ~~Storage~~ Decided: Upstash free tier. A timer run costs about 3 commands.
3. ~~Return-trip alert default~~ Decided: both leave and return alerts are on by default, each with its own toggle in Settings.
4. ~~Weekends~~ Decided: alerts follow the days chosen in onboarding (Monday to Friday by default). No extra weekend rule.
5. ~~Rollout~~ Decided: release to everyone at once. Safeguards below.
6. ~~Name in alerts~~ Decided: use the first name, with a "Use my name in alerts" switch (on by default) and a neutral wording when no name is set.
