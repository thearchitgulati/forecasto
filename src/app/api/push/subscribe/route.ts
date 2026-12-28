import { json, rateLimited } from "@/lib/server/guard";
import { allowedEndpoint } from "@/lib/server/push";
import { getRecord, putRecord, recordId, storeConfigured } from "@/lib/server/store";
import { LEADS, type AlertRecord, type Lead, DEFAULT_EVENING } from "@/lib/alerts";
import type { Mode, Sensitivity } from "@/lib/types";
import { MAX_PLANS, type Plan, type PlanKind } from "@/lib/plans";

const MODES: Mode[] = ["car", "transit", "bike", "walk"];
const SENSITIVE: Sensitivity[] = ["cold", "heat", "rain", "air"];
const b64url = /^[A-Za-z0-9_-]{16,200}={0,2}$/;
const hhmm = /^([01]\d|2[0-3]):[0-5]\d$/;
const KINDS: PlanKind[] = ["school", "washing", "other"];
const weekdays = (v: unknown): number[] => (Array.isArray(v) ? [...new Set<number>(v.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))] : []);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, max) : "");

/** Anything malformed is left out rather than stored. */
function cleanPlans(v: unknown): Plan[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, MAX_PLANS).flatMap((p) => {
    const name = text(p?.name, 40);
    const date = typeof p?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : undefined;
    const days = date ? [] : weekdays(p?.days);
    if (!name || !KINDS.includes(p.kind) || !hhmm.test(p.from ?? "") || !hhmm.test(p.to ?? "") || p.from >= p.to || (!date && !days.length)) return [];
    return [{ id: text(p.id, 24), kind: p.kind as PlanKind, name, days, date, from: p.from, to: p.to }];
  });
}

const num = (v: unknown, min: number, max: number) => (typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : null);

/** Create or update this device's alert record. Everything is validated and rebuilt field by field, never stored as received. */
export async function POST(req: Request) {
  if (!storeConfigured()) return json({ error: "Alerts are not available" }, 503);
  if (rateLimited(req, 20)) return json({ error: "Too many requests" }, 429);
  const raw = await req.text();
  if (raw.length > 4000) return json({ error: "Too large" }, 413);
  let b: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  try {
    b = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const sub = b?.sub;
  if (!sub || typeof sub.endpoint !== "string" || !allowedEndpoint(sub.endpoint) || !b64url.test(sub.keys?.p256dh ?? "") || !b64url.test(sub.keys?.auth ?? ""))
    return json({ error: "Invalid subscription" }, 400);

  const lat = num(b.place?.lat, -90, 90);
  const lon = num(b.place?.lon, -180, 180);
  const cc = typeof b.place?.countryCode === "string" && /^[A-Za-z]{2}$/.test(b.place.countryCode) ? b.place.countryCode.toUpperCase() : null;
  const offset = num(b.offset, -14 * 3600, 14 * 3600);
  const p = b.prefs ?? {};
  const modes = Array.isArray(p.modes) ? MODES.filter((m) => p.modes.includes(m)) : [];
  const days = Array.isArray(p.days) ? [...new Set<number>(p.days.filter((d: unknown) => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6))] : [];
  if (lat === null || lon === null || !cc || offset === null || !hhmm.test(p.leave ?? "") || !hhmm.test(p.ret ?? "") || !modes.length || !Array.isArray(p.days))
    return json({ error: "Invalid settings" }, 400);
  const sensitive = Array.isArray(p.sensitive) ? SENSITIVE.filter((x) => p.sensitive.includes(x)) : [];
  const lead = LEADS.includes(b.lead) ? (b.lead as Lead) : 30;

  // Work is optional. Anything malformed is treated as not set.
  const wLat = num(b.work?.lat, -90, 90);
  const wLon = num(b.work?.lon, -180, 180);
  const wCc = typeof b.work?.countryCode === "string" && /^[A-Za-z]{2}$/.test(b.work.countryCode) ? b.work.countryCode.toUpperCase() : null;
  const work = wLat !== null && wLon !== null && wCc ? { lat: Math.round(wLat * 100) / 100, lon: Math.round(wLon * 100) / 100, countryCode: wCc } : undefined;

  const id = recordId(sub.endpoint);
  const old = await getRecord(id);
  const rec: AlertRecord = {
    id,
    sub: { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
    place: { lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100, countryCode: cc },
    work,
    plans: cleanPlans(b.plans),
    prefs: { name: b.useName !== false && typeof p.name === "string" ? p.name.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 40) : "", modes, leave: p.leave, ret: p.ret, days, sensitive },
    units: { temp: b.units?.temp === "f" ? "f" : "c", wind: b.units?.wind === "mph" ? "mph" : "kmh" },
    h12: b.h12 === true,
    lead,
    trips: { leave: b.trips?.leave !== false, ret: b.trips?.ret !== false },
    useName: b.useName !== false,
    offset,
    sent: old?.sent ?? {},
    told: old?.told,
    evening: hhmm.test(b.evening ?? "") ? b.evening : (old?.evening ?? DEFAULT_EVENING),
    createdAt: old?.createdAt ?? Date.now(),
    seenAt: Date.now(),
  };
  await putRecord(rec);
  return json({ ok: true });
}
