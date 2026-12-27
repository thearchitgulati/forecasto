# Architecture

The browser holds the user's settings and last forecast. Next.js routes fetch weather and place names, so the browser never calls those services directly. A server database is used only for alerts.

| Path | What it does |
| --- | --- |
| `src/lib/engine.ts` | Rules engine: trip windows, scenarios, ranking |
| `src/lib/regions.ts` | Launch countries, thresholds, default units |
| `src/lib/comingup.ts`, `highlight.ts` | What is coming in the next few days and hours |
| `src/lib/ask.ts` | The assistant's questions and answers |
| `src/lib/activities.ts` | Best times for running, cycling and dog walks |
| `src/lib/season.ts`, `season-data.ts` | Seasonal city advice, from official sources |
| `src/lib/alerts.ts` | When an alert is due and what it says |
| `src/lib/server/` | Open-Meteo and Nominatim calls, alert storage, Web Push |
| `src/app/api/` | Cached, rate-limited, input-checked routes |
| `src/components/` | The interface |
| `public/sw.js` | Service worker: offline shell and notifications |
| `scripts/make-icons.mjs` | Regenerates the app icons |
