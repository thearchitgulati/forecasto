# Forecasto v1

Weather, turned into decisions. An installable Next.js web app that turns the forecast into advice for commuters: when to leave, what to carry and how to get there. No AI: a rules engine with 12 scenarios written ahead of time. The full spec is in [docs/PRD.md](docs/PRD.md).

Live: https://forecasto-three.vercel.app. Every push to `main` deploys to production on Vercel; other branches get preview deploys.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000 (service worker off in dev)
npm test           # rules engine tests
npm run build && npm start   # production, with the service worker
```

No API keys are needed: weather, air quality and city search come from Open-Meteo, and the city for a location comes from OpenStreetMap Nominatim, all called from the app's own server routes. If a keyed provider is added later, put the key in `.env.local` (never `NEXT_PUBLIC_`, never committed).

## Where things are

| Path | What it does |
| --- | --- |
| `src/lib/engine.ts` | Rules engine: commute windows, the 12 v1 scenarios, ranking, top 3 |
| `src/lib/regions.ts` | Launch countries, regional thresholds, default units |
| `src/lib/server/openmeteo.ts` | Calls to Open-Meteo and Nominatim, normalized into one `Weather` shape |
| `src/app/api/*` | `weather`, `places`, `reverse` (cached, rate-limited, input-checked) and `events` (anonymous analytics log) |
| `src/components/App.tsx` | App state: onboarding, home, refresh, offline and error states |
| `src/components/Hero.tsx` | The typographic recommendation hero |
| `src/components/Sky.tsx` | Animated weather backgrounds |
| `public/sw.js` | Service worker: app shell offline; the last forecast lives in localStorage |
| `scripts/make-icons.mjs` | Regenerates the app icons |

## Known gaps in v1

- Analytics events are written to the server log as JSON lines; the analytics tool is still to be chosen.
- The first screen is rendered in the browser from localStorage; server rendering from the `place` cookie is not done yet.
- Install prompts per platform need checking on real devices (iPhone, Android, macOS Safari, Windows).
- Open-Meteo's free tier is for non-commercial use.

## Alerts (v2, in progress on the `v2-alerts` branch)

Alerts message people shortly before their usual leave and return times, only when the weather changes their plan. See `docs/PRD-v2.md`.

How it fits together:
- `src/lib/alerts.ts`: pure logic. When is an alert due, and what does it say. Reuses the engine and the trip verdict, so alerts match the app.
- `src/lib/server/store.ts`: records in Upstash Redis over REST (in memory in development; alerts switch off in production without Upstash).
- `src/lib/server/push.ts`: Web Push with VAPID.
- `src/app/api/push/`: `key`, `subscribe`, `unsubscribe`, and `run` (the scheduler, called every 10 minutes by a [cron-job.org](https://cron-job.org) job that sends the secret; `?pause=1` and `?pause=0` are the kill switch and need `ADMIN_SECRET`; a run with a failed forecast or send answers 502).
- `public/sw.js`: shows the notification and handles taps and the Useful / Not useful buttons.
- `src/components/useAlerts.ts`, `AlertsCard.tsx`, and the Alerts section of `Settings.tsx`: the app side.

Server settings (never `NEXT_PUBLIC_`, never committed; locally in `.env.local`):

| Name | What it is |
|---|---|
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | The Upstash database (the Vercel integration's `KV_REST_API_URL` and `KV_REST_API_TOKEN` work too) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Generate with `npx web-push generate-vapid-keys` |
| `CRON_SECRET` | A long random string the timer sends as `Authorization: Bearer <secret>` |
| `VAPID_SUBJECT` (optional) | A URL, not an email; defaults to the site |
| `ALERTS_BETA=1` (optional) | Soak mode: alerts show only in browsers that opened `/?alerts=beta` once, or where the credits line at the bottom of Settings was tapped five times (for the iPhone home-screen app). Remove it to release to everyone |
| `ADMIN_SECRET` | A second long random string, only for `?pause=1` and `?pause=0`. Never give it to the timer service |
| `ALERTS_PAUSED=1` (optional) | Also stops sending, but needs a redeploy; prefer `?pause=1` |

With any of the first three groups missing, the app shows no alert UI at all.

Try it locally: run the app, then call `/api/push/run?now=2026-12-23T07:35:00Z` with the secret to simulate a time (development only).

Daily totals (alerts offered, turned on, sent, opened, rated) are kept in Upstash as numbers only. Read them with the admin secret:

```bash
curl -H "Authorization: Bearer $ADMIN_SECRET" "https://forecasto-three.vercel.app/api/push/stats?days=14"
```
