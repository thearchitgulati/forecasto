// Alert logic for v2: when is an alert due, and what does it say?
// Pure functions shared by the scheduler (server) and the tests. An alert reuses the app's own
// trip verdict and rules engine, so a notification never disagrees with the home screen.

import type { Mode, Sensitivity, Units, Weather } from "./types";
import { evaluate, returnForecast, DEFAULT_PREFS } from "./engine";
import { thresholdsFor } from "./regions";
import { verdict } from "./verdict";
import { brief, notable, sentence, TITLE, type Kind, type Notable, withRain } from "./notable";
import { outing, rainLine } from "./windows";
import { EARLY_NOTE_DAYS, occursOn, readPlan, type Plan } from "./plans";
import { dayOfWeek, fmtTemp, fmtWind, localStamp, nowStamp, stampToLocal } from "./format";
import { addDays, isOvernight } from "./shift";

/** "evening" is the message the day before about all of tomorrow; the others only follow a change. */
export type Trip = "evening" | "leave" | "ret";
export const DEFAULT_EVENING = "20:00";
const EVENING_WINDOW = 180; // how late the evening message may still go, if the scheduler is behind
export const LEADS = [15, 30, 60] as const;
const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export type Lead = (typeof LEADS)[number];

export type PushSub = { endpoint: string; keys: { p256dh: string; auth: string } };

/** Everything the server keeps about one opted-in device. No account, no email, no live location. */
export type AlertRecord = {
  id: string;
  sub: PushSub;
  place: { lat: number; lon: number; countryCode: string }; // Home, rounded to about 1 km
  work?: { lat: number; lon: number; countryCode: string }; // used for the trip home, when set
  prefs: { name: string; modes: Mode[]; leave: string; ret: string; days: number[]; sensitive?: Sensitivity[] };
  plans?: Plan[]; // names and times of anything else the weather could get in the way of
  units: Units;
  h12: boolean;
  lead: Lead;
  trips: Record<"leave" | "ret", boolean>;
  useName: boolean;
  offset: number; // last known UTC offset of the place, in seconds
  sent: Partial<Record<Trip, string>>; // trip -> local date an alert was last sent (for "evening", the day it was about)
  evening?: string; // when the evening message goes, "HH:MM"
  told?: { date: string; kinds: string[] }; // what the evening message said, so only changes follow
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

const timeOf = (r: AlertRecord, trip: "leave" | "ret") => (trip === "leave" ? r.prefs.leave : r.prefs.ret);

/** Whether `date` is a travel day this person wants to hear about. */
const commutes = (r: AlertRecord, date: string) => (r.trips.leave || r.trips.ret) && r.prefs.days.includes(dayOfWeek(date));

/** Plans worth mentioning the evening before `date`: those on that day, and one-offs coming up soon. */
const plansFor = (r: AlertRecord, date: string) =>
  (r.plans ?? []).flatMap((p) => {
    if (occursOn(p, date)) return [{ plan: p, on: date }];
    const early = addDays(date, EARLY_NOTE_DAYS - 1);
    return p.date === early ? [{ plan: p, on: early }] : [];
  });

/**
 * Trips whose alert is due now. An alert is due from (trip time minus lead) until the trip starts, so a late
 * scheduler run delays it instead of losing it. Never after that, only on chosen days, once per trip per day.
 * `slack` widens the window; the scheduler uses it to pre-filter with a possibly out-of-date UTC offset.
 */
export function tripsDue(r: AlertRecord, nowMs: number, utcOffsetSeconds: number, slack = 0): { trip: Trip; date: string }[] {
  const nowS = nowStamp(utcOffsetSeconds, nowMs);
  const today = stampToLocal(nowS).slice(0, 10);
  const out: { trip: Trip; date: string }[] = [];
  // The evening before. A night shift has no useful "evening before", so it hears a few hours ahead.
  for (const date of [today, addDays(today, 1)]) {
    if (r.sent.evening === date) continue;
    const commute = commutes(r, date);
    if (!commute && !plansFor(r, date).length) continue;
    const leaveS = localStamp(`${date}T${r.prefs.leave.slice(0, 5)}`);
    const start = commute && isOvernight(r.prefs) ? leaveS - 180 : localStamp(`${addDays(date, -1)}T${r.evening ?? DEFAULT_EVENING}`);
    const end = commute ? Math.min(start + EVENING_WINDOW, leaveS - r.lead) : start + EVENING_WINDOW;
    if (nowS >= start - slack && nowS < end + slack) out.push({ trip: "evening", date });
  }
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
const keyOf = (n: Notable) => `${n.leg}:${n.kind as Kind}`;

function plainTrip(w: Weather, r: AlertRecord, trip: "leave" | "ret", date: string, work: Weather | null): Built | null {
  const at = trip === "ret" ? returnForecast(w, work) : w;
  const hour = at.hourly.find((h) => h.time === `${date}T${timeOf(r, trip).slice(0, 2)}:00`);
  if (!hour) return null;
  const v = verdict(hour, r.place.countryCode, at.hourly, r.prefs.sensitive);
  if (v.tone === "ok") return null;
  const name = r.useName ? r.prefs.name.trim() : "";
  const when = trip === "leave" ? "when you leave" : "on your way home";
  return {
    title: name ? `${name}, ${lowerFirst(v.text)} ${when}` : `${v.text} ${when}`,
    body: `${fmtTemp(hour.temp, r.units, true)}, feels ${fmtTemp(hour.feels, r.units, true)}. Gusts ${fmtWind(hour.gust, r.units)}.`,
    tag: `${trip}-${date}`,
    url: `/?alert=${trip}`,
    trip,
    date,
    kinds: [],
  };
}

/** A sent message, plus what it covered, for the next one to compare against. */
export type Built = AlertMessage & { kinds: string[] };

/**
 * The alert due now, or null when there is nothing worth saying. In the evening that means tomorrow stands
 * out; before a trip it means something has turned up since the evening message.
 */
export function buildAlert(w: Weather, r: AlertRecord, trip: Trip, date: string, nowMs: number, work: Weather | null = null): Built | null {
  const prefs = { ...DEFAULT_PREFS, ...r.prefs };
  const startDay = trip === "ret" && isOvernight(prefs) ? addDays(date, -1) : date;
  const nowS = nowStamp(w.utcOffsetSeconds, nowMs);
  // Outside the launch countries there are no local norms to judge by: a plain note about the trip.
  if (!thresholdsFor(r.place.countryCode)) return trip === "evening" ? null : plainTrip(w, r, trip, date, work);
  // In the evening, a day with plans but no travel has nothing to say about trips.
  let list = trip === "evening" && !commutes(r, startDay) ? [] : notable(w, prefs, r.place.countryCode, r.units, r.h12, startDay, work, nowS);
  if (trip !== "evening") {
    const told = r.told?.date === startDay ? r.told.kinds : [];
    list = list.filter((n) => n.leg === trip && !told.includes(keyOf(n)));
  }
  const conditions = { country: r.place.countryCode, units: r.units, h12: r.h12, sensitive: r.prefs.sensitive };
  const plans =
    trip === "evening"
      ? plansFor(r, date).flatMap(({ plan, on }) => {
          const read = readPlan(w, plan, on, conditions);
          if (!read?.bad) return [];
          const early = on !== date;
          const line = `${plan.name}${early ? ` on ${WEEKDAY[dayOfWeek(on)]}` : ""}: ${read.text}${early ? " May change." : ""}`;
          return [{ read, line, early }];
        })
      : [];
  if (!list.length && !plans.length) return null;
  const rules = thresholdsFor(r.place.countryCode, prefs.sensitive)!;
  list = withRain(list, rainLine(outing(w, prefs, startDay, work, nowS), rules, r.h12));

  const name = r.useName ? r.prefs.name.trim() : "";
  const lead = plans[0];
  const what = list.length
    ? list
        .slice(0, 2)
        .map((n, i) => (i ? TITLE[n.kind].toLowerCase() : TITLE[n.kind]))
        .join(" and ")
    : lead.read.plan.kind === "washing"
      ? "No drying"
      : `${lead.read.kind ? TITLE[lead.read.kind] : "Weather"} for ${lead.read.plan.name}`;
  const when = trip === "evening" ? (isOvernight(prefs) ? "tonight" : "tomorrow") : trip === "leave" ? "when you leave" : "on your way home";
  const title = `${what} ${!list.length && lead.early ? `on ${WEEKDAY[dayOfWeek(lead.read.date)]}` : when}`;
  // In the evening, say each thing briefly with one tip; a trip has room for the fuller advice.
  const res = trip === "evening" ? null : evaluate(w, r.prefs, r.place.countryCode, r.units, r.h12, nowMs, work);
  const trips = res ? brief(res, list, r.units, r.h12)[0].detail : [...list.slice(0, 3).map((n) => `${n.text}.`), list.find((n) => n.tip)?.tip].filter(Boolean).join(" ") || (list[0] ? sentence(list[0]) : "");
  // One message a day, however many plans there are.
  const body = [trips, ...plans.slice(0, 2).map((p) => p.line)].filter(Boolean).join(" ");
  return {
    title: name ? `${name}, ${lowerFirst(title)}` : title,
    // A second message about the same day says why it is arriving.
    body: trip !== "evening" && r.told?.date === startDay ? `Changed since last night: ${lowerFirst(body)}` : body,
    tag: `${trip}-${date}`,
    url: `/?alert=${trip}`,
    trip,
    date,
    kinds: list.map(keyOf),
  };
}
