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
