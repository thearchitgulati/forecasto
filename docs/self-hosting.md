# Self-hosting

```bash
npm install
npm run dev                     # http://localhost:3000 (service worker off)
npm test                        # unit tests
npm run build && npm start      # production, with the service worker
```

Deploy to any host that runs Next.js, such as Vercel. The core app needs no settings. Open-Meteo's free tier is for non-commercial use only.

## Alerts

Alerts need the settings below, listed in [`.env.example`](../.env.example). Put them in `.env.local` locally and in your host's settings in production. Never prefix them with `NEXT_PUBLIC_`, and never commit them.

| Name | What it is |
|---|---|
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | The Upstash database (the Vercel integration's `KV_REST_API_URL` and `KV_REST_API_TOKEN` work too) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Generate with `npx web-push generate-vapid-keys` |
| `CRON_SECRET` | A long random string the timer sends as `Authorization: Bearer <secret>` |
| `VAPID_SUBJECT` (optional) | A URL, not an email; defaults to the site |
| `ADMIN_SECRET` | A second long random string, only for `?pause=1` and `?pause=0`. Never give it to the timer service |
| `ALERTS_PAUSED=1` (optional) | Also stops sending, but needs a redeploy; prefer `?pause=1` |

With any of the first three groups missing, the app shows no alert UI at all.

In development, alert records are held in memory if Upstash is not set.

A timer must call `/api/push/run` every 10 minutes with the header `Authorization: Bearer <CRON_SECRET>`; [cron-job.org](https://cron-job.org) works. A run with a failed forecast or send answers 502. `?pause=1` and `?pause=0` stop and restart sending, and need `ADMIN_SECRET`.

To try it locally, run the app and call `/api/push/run?now=2026-12-23T07:35:00Z` with the secret to simulate a time (development only).

Daily totals (numbers only):

```bash
curl -H "Authorization: Bearer $ADMIN_SECRET" "https://your-site/api/push/stats?days=14"
```

For a readable summary (who stays, whether alerts stay on, what people say was missed):

```bash
SITE=https://your-site node scripts/report.mjs 28
```
