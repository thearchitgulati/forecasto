// Alert logic for v2: when is an alert due, and what does it say?
// Pure functions shared by the scheduler (server) and the tests. An alert reuses the app's own
// trip verdict and rules engine, so a notification never disagrees with the home screen.

import { isSnow } from "./snow";
import type { Mode, Sensitivity, Units, Weather } from "./types";
import { evaluate, returnForecast } from "./engine";
import { dayOfWeek, fmtTemp, fmtWind, localStamp, nowStamp, stampToLocal } from "./format";
import { verdict } from "./verdict";
import { addDays, isOvernight } from "./shift";

export type Trip = "leave" | "ret";
export const LEADS = [15, 30, 60] as const;
export type Lead = (typeof LEADS)[number];

export type PushSub = { endpoint: string; keys: { p256dh: string; auth: string } };

/** Everything the server keeps about one opted-in device. No account, no email, no live location. */
export type AlertRecord = {
  id: string;
  sub: PushSub;
  place: { lat: number; lon: number; countryCode: string }; // Home, rounded to about 1 km
  work?: { lat: number; lon: number; countryCode: string }; // used for the trip home, when set
  prefs: { name: string; modes: Mode[]; leave: string; ret: string; days: number[]; sensitive?: Sensitivity[] };
  units: Units;
  h12: boolean;
  lead: Lead;
  trips: Record<Trip, boolean>;
  useName: boolean;
  offset: number; // last known UTC offset of the place, in seconds
  sent: Partial<Record<Trip, string>>; // trip -> local date an alert was last sent
  createdAt: number;
  seenAt?: number; // last time the app on this device checked in
};

/** Records nobody has used for this long are deleted: no app open and no alert sent. */
export const STALE_DAYS = 180;
export function isStale(r: AlertRecord, nowMs: number): boolean {
  const lastSent = Math.max(0, ...Object.values(r.sent).map((d) => Date.parse(d!) || 0));
  return nowMs - Math.max(r.createdAt, r.seenAt ?? 0, lastSent) > STALE_DAYS * 86400_000;
}

export type AlertMessage = { title: string; body: string; tag: string; url: string; trip: Trip; date: string };

const timeOf = (r: AlertRecord, trip: Trip) => (trip === "leave" ? r.prefs.leave : r.prefs.ret);

/**
 * Trips whose alert is due now. An alert is due from (trip time minus lead) until the trip starts, so a late
 * scheduler run delays it instead of losing it. Never after that, only on chosen days, once per trip per day.
 * `slack` widens the window; the scheduler uses it to pre-filter with a possibly out-of-date UTC offset.
 */
export function tripsDue(r: AlertRecord, nowMs: number, utcOffsetSeconds: number, slack = 0): { trip: Trip; date: string }[] {
  const nowS = nowStamp(utcOffsetSeconds, nowMs);
  const today = stampToLocal(nowS).slice(0, 10);
  const out: { trip: Trip; date: string }[] = [];
  for (const trip of ["leave", "ret"] as const) {
    if (!r.trips[trip]) continue;
    // Tomorrow too: the alert for a trip just after midnight is due the evening before.
    for (const date of [today, addDays(today, 1)]) {
      // A night shift's trip home belongs to the day the shift started.
      const startDay = trip === "ret" && isOvernight(r.prefs) ? addDays(date, -1) : date;
      if (!r.prefs.days.includes(dayOfWeek(startDay)) || r.sent[trip] === date) continue;
      const tripS = localStamp(`${date}T${timeOf(r, trip).slice(0, 5)}`);
      const alertS = tripS - r.lead;
      if (nowS >= alertS - slack && nowS < tripS + slack) out.push({ trip, date });
    }
  }
  return out;
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The alert for one trip, or null when the day is fine (alerts only fire when it matters). */
export function buildAlert(w: Weather, r: AlertRecord, trip: Trip, date: string, nowMs: number, work: Weather | null = null): AlertMessage | null {
  const hm = timeOf(r, trip);
  const at = trip === "ret" ? returnForecast(w, work) : w;
  const hour = at.hourly.find((h) => h.time === `${date}T${hm.slice(0, 2)}:00`);
  if (!hour) return null;
  const v = verdict(hour, r.place.countryCode, at.hourly, r.prefs.sensitive);
  if (v.tone === "ok") return null;

  const name = r.useName ? r.prefs.name.trim() : "";
  const res = evaluate(w, r.prefs, r.place.countryCode, r.units, r.h12, nowMs, work);
  const top = res?.recommendations[0];

  let title: string;
  let body: string;
  if (top) {
    title = name ? `${name}, ${lowerFirst(top.headline)}` : top.headline;
    body = top.detail;
  } else {
    const when = trip === "leave" ? "when you leave" : "on your way home";
    title = name ? `${name}, ${lowerFirst(v.text)} ${when}` : `${v.text} ${when}`;
    body = `${fmtTemp(hour.temp, r.units, true)}, feels ${fmtTemp(hour.feels, r.units, true)}. ${isSnow(hour) ? "Snow" : "Rain"} ${hour.pop}%, gusts ${fmtWind(hour.gust, r.units)}.`;
  }
  return { title, body, tag: `${trip}-${date}`, url: `/?alert=${trip}`, trip, date };
}
