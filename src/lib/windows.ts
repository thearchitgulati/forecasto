// When it rains, and how the outing changes from start to finish, as one short sentence each.

import type { Hour, Prefs, Weather } from "./types";
import { returnForecast } from "./engine";
import { retDate } from "./shift";
import type { Personal } from "./regions";
import { isSnow } from "./snow";
import { dayOfWeek, fmtTime, localStamp, minutesOf, stampToLocal } from "./format";

/** The hours of an outing, both ends included. */
export function span(w: Weather, fromStamp: number, toStamp: number): Hour[] {
  return w.hourly.filter((h) => {
    const s = localStamp(h.time);
    return s + 60 > fromStamp && s <= toStamp;
  });
}

const hourFloor = (s: number) => Math.floor(s / 60) * 60;

/**
 * Everything from setting out to getting home on `date`, using Work's forecast for the way back. A day
 * that isn't a usual one runs 8 AM to 8 PM. With `nowS`, hours that have gone are left out.
 */
export function outing(w: Weather, prefs: Prefs, date: string, work: Weather | null = null, nowS?: number, commute = prefs.days.includes(dayOfWeek(date))): Hour[] {
  const from = localStamp(`${date}T${commute ? prefs.leave.slice(0, 2) : "08"}:00`);
  const ret = commute ? hourFloor(localStamp(`${retDate(date, prefs)}T00:00`) + minutesOf(prefs.ret)) : localStamp(`${date}T20:00`);
  const start = nowS === undefined ? from : Math.max(from, hourFloor(nowS));
  const back = commute ? returnForecast(w, work) : w;
  if (start > ret) return [];
  // span() includes the hour that starts at its end, so the way home itself comes from `back`.
  return [...span(w, start, ret - 60).filter((h) => localStamp(h.time) < ret), ...span(back, Math.max(start, ret), ret)];
}

const wetAt = (h: Hour, t: Personal) => !isSnow(h) && h.pop >= t.rainPossible;

/** "Dry until 4 PM, rain likely to 7 PM." Null when there is no rain to speak of. */
export function rainLine(hours: Hour[], t: Personal, h12: boolean): string | null {
  const runs: Hour[][] = [];
  hours.forEach((h, i) => {
    if (!wetAt(h, t)) return;
    if (i && wetAt(hours[i - 1], t)) runs[runs.length - 1].push(h);
    else runs.push([h]);
  });
  if (!runs.length) return null;

  const at = (s: number) => fmtTime(stampToLocal(s), h12, true);
  const from = (r: Hour[]) => at(localStamp(r[0].time));
  const to = (r: Hour[]) => at(localStamp(r[r.length - 1].time) + 60);
  const rain = runs.flat().some((h) => h.pop >= t.rainLikely) ? "rain likely" : "rain possible";
  const Rain = rain.charAt(0).toUpperCase() + rain.slice(1);
  const [first] = runs;
  const startsWet = wetAt(hours[0], t);
  const endsWet = wetAt(hours[hours.length - 1], t);

  if (runs.length > 1) return `${Rain} from ${from(first)} to ${to(first)}, and again from ${from(runs[1])}.`;
  if (startsWet && endsWet) return `${Rain} from ${from(first)} to ${to(first)}.`;
  if (startsWet) return `${Rain} until ${to(first)}, then dry.`;
  if (endsWet) return `Dry until ${from(first)}, then ${rain}.`;
  return `Dry until ${from(first)}, ${rain} to ${to(first)}.`;
}

/** "Cold at 8 AM, warmer by 1 PM." Null when it feels much the same from start to finish. */
export function swingLine(hours: Hour[], t: Personal, h12: boolean): string | null {
  if (hours.length < 2) return null;
  const at = (h: Hour) => fmtTime(h.time, h12, true);
  const start = hours[0];
  const end = hours[hours.length - 1];
  const peak = hours.reduce((m, h) => (h.feels > m.feels ? h : m));
  const word = (v: number) => (v <= t.carryJacket ? "Cold" : v <= t.carryJacket + 6 ? "Cool" : v >= t.hotRide ? "Hot" : "Mild");

  if (peak.feels - start.feels >= 8) {
    const later = peak.feels >= t.hotRide ? "hot" : "warmer";
    return `${word(start.feels)} at ${at(start)}, ${later} by ${at(peak)}.`;
  }
  if (start.feels - end.feels >= 6) return `Much colder by ${at(end)}.`;
  return null;
}
