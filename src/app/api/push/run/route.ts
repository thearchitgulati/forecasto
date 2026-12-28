import { hasSecret } from "@/lib/server/auth";
import { json } from "@/lib/server/guard";
import { cached } from "@/lib/server/guard";
import { fetchWeather } from "@/lib/server/openmeteo";
import { sendPush } from "@/lib/server/push";
import { allRecords, bump, commandCount, deleteRecord, isPaused, markSent, setPaused, storeConfigured } from "@/lib/server/store";
import { buildAlert, isStale, tripsDue, type AlertRecord } from "@/lib/alerts";

// The scheduler. An outside timer calls this every 10 minutes with the shared secret.
// It looks for devices whose trip alert is due, checks the forecast once per place, and sends only when it matters.

const MAX_SENDS_PER_RUN = 200; // a bug must not be able to flood anyone
const PREFILTER_SLACK_MIN = 90; // the stored UTC offset can be an hour out around a clock change

const placeKey = (p: { lat: number; lon: number }) => `${p.lat},${p.lon}`;
const forecast = (key: string) => {
  const [lat, lon] = key.split(",").map(Number);
  return cached("weather", key, 10 * 60_000, () => fetchWeather(lat, lon));
};

async function run(req: Request) {
  const url = new URL(req.url);
  const pause = url.searchParams.get("pause");
  // Pausing needs its own secret: the timer service holds CRON_SECRET and must not be able to switch alerts off.
  if (!hasSecret(req, pause === null ? process.env.CRON_SECRET : process.env.ADMIN_SECRET)) return json({ error: "Unauthorised" }, 401);
  if (!storeConfigured()) return json({ error: "Alerts are not available" }, 503);

  // The kill switch: ?pause=1 stops all sending, ?pause=0 resumes. It is stored, so it needs no deploy.
  if (pause === "1" || pause === "0") {
    await setPaused(pause === "1");
    return json({ paused: pause === "1" });
  }
  if (process.env.ALERTS_PAUSED === "1" || (await isPaused())) return json({ paused: true, sent: 0 });

  // Development only: pretend it is another time, to test without waiting.
  const asked = process.env.NODE_ENV !== "production" ? Date.parse(url.searchParams.get("now") ?? "") : NaN;
  const now = Number.isFinite(asked) ? asked : Date.now();

  const all = await allRecords();
  const records = all.filter((r) => !isStale(r, now));
  // At most a few per run, so a bad clock can't wipe everything at once.
  for (const r of all.filter((x) => isStale(x, now)).slice(0, 20)) await deleteRecord(r.id);
  const candidates = records.filter((r) => tripsDue(r, now, r.offset, PREFILTER_SLACK_MIN).length > 0);
  const byPlace = new Map<string, AlertRecord[]>();
  for (const r of candidates) {
    const k = placeKey(r.place);
    byPlace.set(k, [...(byPlace.get(k) ?? []), r]);
  }

  const tally = { checked: records.length, candidates: candidates.length, places: byPlace.size, due: 0, sent: 0, gone: 0, failed: 0, dry: 0, quiet: 0, capped: 0 };
  for (const [k, group] of byPlace) {
    let w;
    try {
      w = await forecast(k);
    } catch {
      tally.failed += group.length; // no forecast, no alert: never guess
      continue;
    }
    for (const r of group) {
      for (const { trip, date } of tripsDue(r, now, w.utcOffsetSeconds)) {
        tally.due++;
        // Work's forecast is only fetched when it covers a trip home. If it fails, Home's is used.
        const work = trip !== "leave" && r.work ? await forecast(placeKey(r.work)).catch(() => null) : null;
        const msg = buildAlert(w, r, trip, date, now, work);
        if (!msg) {
          tally.quiet++; // the day is fine: say nothing
          continue;
        }
        if (tally.sent + tally.dry >= MAX_SENDS_PER_RUN) {
          tally.capped++;
          continue;
        }
        const { kinds, ...payload } = msg;
        const res = await sendPush(r.sub, payload);
        if (res === "gone") {
          await deleteRecord(r.id);
          tally.gone++;
          break;
        }
        if (res === "failed") {
          tally.failed++; // stays due, so the next run inside the catch-up window retries
          continue;
        }
        const told = trip === "evening" ? { date, kinds } : undefined;
        await markSent(r, trip, date, w.utcOffsetSeconds, told);
        r.sent = { ...r.sent, [trip]: date };
        if (told) r.told = told;
        tally[res]++;
      }
    }
  }
  if (tally.sent) await bump("sent", tally.sent);
  // A failed forecast or send answers with an error, so the timer service can flag it. The next run retries.
  return json({ ...tally, commands: commandCount() }, tally.failed ? 502 : 200);
}

export const GET = run;
export const POST = run;
