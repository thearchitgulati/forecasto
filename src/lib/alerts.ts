// Alert logic for v2: when is an alert due, and what does it say?
// Pure functions shared by the scheduler (server) and the tests. An alert reuses the app's own
// trip verdict and rules engine, so a notification never disagrees with the home screen.

import type { Mode, Units, Weather } from "./types";
import { evaluate } from "./engine";
import { dayOfWeek, fmtTemp, fmtWind, localStamp, nowStamp, stampToLocal } from "./format";
import { verdict } from "./verdict";

export type Trip = "leave" | "ret";
export const LEADS = [15, 30, 60] as const;
export type Lead = (typeof LEADS)[number];

export type PushSub = { endpoint: string; keys: { p256dh: string; auth: string } };

/** Everything the server keeps about one opted-in device. No account, no email, no live location. */
export type AlertRecord = {
  id: string;
  sub: PushSub;
  place: { lat: number; lon: number; countryCode: string }; // rounded to about 1 km
  prefs: { name: string; modes: Mode[]; leave: string; ret: string; days: number[] };
  units: Units;
  h12: boolean;
  lead: Lead;
  trips: Record<Trip, boolean>;
  useName: boolean;
  offset: number; // last known UTC offset of the place, in seconds
  sent: Partial<Record<Trip, string>>; // trip -> local date an alert was last sent
  createdAt: number;
};

export type AlertMessage = { title: string; body: string; tag: string; url: string; trip: Trip; date: string };

/** A late or missed scheduler run may still deliver an alert, up to this long after its target time. */
export const CATCH_UP_MIN = 15;

const timeOf = (r: AlertRecord, trip: Trip) => (trip === "leave" ? r.prefs.leave : r.prefs.ret);

/**
 * Trips whose alert is due now. An alert is due from (trip time minus lead) for CATCH_UP_MIN minutes,
 * never once the trip time has passed, on the user's chosen days, and only once per trip per day.
 * `slack` widens the window; the scheduler uses it to pre-filter with a possibly out-of-date UTC offset.
 */
export function tripsDue(r: AlertRecord, nowMs: number, utcOffsetSeconds: number, slack = 0): { trip: Trip; date: string }[] {
  const nowS = nowStamp(utcOffsetSeconds, nowMs);
  const date = stampToLocal(nowS).slice(0, 10);
  const out: { trip: Trip; date: string }[] = [];
  for (const trip of ["leave", "ret"] as const) {
    if (!r.trips[trip] || !r.prefs.days.includes(dayOfWeek(date)) || r.sent[trip] === date) continue;
    const tripS = localStamp(`${date}T${timeOf(r, trip).slice(0, 5)}`);
    const alertS = tripS - r.lead;
    if (nowS >= alertS - slack && nowS <= alertS + CATCH_UP_MIN + slack && nowS < tripS + slack) out.push({ trip, date });
  }
  return out;
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The alert for one trip, or null when the day is fine (alerts only fire when it matters). */
export function buildAlert(w: Weather, r: AlertRecord, trip: Trip, date: string, nowMs: number): AlertMessage | null {
  const hm = timeOf(r, trip);
  const hour = w.hourly.find((h) => h.time === `${date}T${hm.slice(0, 2)}:00`);
  if (!hour) return null;
  const v = verdict(hour, r.place.countryCode);
  if (v.tone === "ok") return null;

  const name = r.useName ? r.prefs.name.trim() : "";
  const res = evaluate(w, r.prefs, r.place.countryCode, r.units, r.h12, nowMs);
  const top = res?.recommendations[0];

  let title: string;
  let body: string;
  if (top) {
    title = name ? `${name}, ${lowerFirst(top.headline)}` : top.headline;
    body = top.detail;
  } else {
    const when = trip === "leave" ? "when you leave" : "on your way home";
    title = name ? `${name}, ${lowerFirst(v.text)} ${when}` : `${v.text} ${when}`;
    body = `${fmtTemp(hour.temp, r.units, true)}, feels ${fmtTemp(hour.feels, r.units, true)}. Rain ${hour.pop}%, gusts ${fmtWind(hour.gust, r.units)}.`;
  }
  return { title, body, tag: `${trip}-${date}`, url: `/?alert=${trip}`, trip, date };
}
