// What's worth knowing over the next few days, from the live forecast. Empty when there is nothing:
// the app then says nothing rather than filling the space.

import type { Hour, Sensitivity, Units, Weather } from "./types";
import { thresholdsFor } from "./regions";
import { newFog, pastHours, worseAir } from "./notable";
import { iceRisk, isSnow } from "./snow";
import { dayOfWeek, fmtTemp, fmtTime, fmtWind, localStamp, stampToLocal } from "./format";

export type Coming = {
  date: string;
  /** "Today", "Tonight", "Tomorrow" or a weekday. */
  when: string;
  soon: boolean; // today or tomorrow
  title: string; // "Heavy rain and strong winds"
  detail: string; // "From 2 AM. Gusts up to 87 km/h."
  /** What it covers, so the screen can leave out what the headline has already said. */
  kinds: string[];
};

const DAYS_AHEAD = 4;
const MAX_ITEMS = 3;
const HEAVY_MM = 20; // over a day
const SNOW_MM = 1; // water equivalent over a day, about 1 cm of snow: less is a flurry
const EXTREME_COLD: Record<string, number> = { CA: -25, US: -18, GB: -5, AU: 0, IN: 5 };
const KIND: Record<string, string> = {
  thunderstorms: "storm", "freezing rain": "ice", snow: "snow", ice: "ice", "heavy rain": "downpour", rain: "rain", "strong winds": "gale",
  fog: "fog", "extreme heat": "heat", "bitter cold": "freeze", "unhealthy air": "air",
};
const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type Found = { name: string; from: Hour; hits: Hour[]; note?: (hs: Hour[]) => string };

/** One entry per day with something worth knowing. */
function days(w: Weather, country: string, units: Units, h12: boolean, nowStampValue: number, sensitive: Sensitivity[] = []): (Coming & { offset: number; found: Found[] })[] {
  const t = thresholdsFor(country, sensitive);
  const cold = EXTREME_COLD[country.toUpperCase()] ?? -18;
  const today = stampToLocal(nowStampValue).slice(0, 10);
  const start = localStamp(`${today}T00:00`);
  const out: (Coming & { offset: number; found: Found[] })[] = [];

  for (let d = 0; d < DAYS_AHEAD; d++) {
    const date = stampToLocal(start + d * 1440).slice(0, 10);
    const hours = w.hourly.filter((h) => h.time.startsWith(date) && localStamp(h.time) >= nowStampValue - 30);
    const found: Found[] = [];
    const add = (name: string, match: (h: Hour) => boolean, note?: (hs: Hour[]) => string) => {
      const hs = hours.filter(match);
      if (hs.length) found.push({ name, from: hs[0], hits: hs, note });
    };
    const near = d < 2; // fog and everyday rain are only worth forecasting a day ahead

    add("thunderstorms", (h) => h.code >= 95);
    add("freezing rain", (h) => iceRisk(h, w.hourly) === "freezing-rain");
    if (hours.filter(isSnow).reduce((s, h) => s + h.precip, 0) >= SNOW_MM) add("snow", isSnow);
    add("ice", (h) => iceRisk(h, w.hourly) === "icy");
    const wet = hours.filter((h) => !isSnow(h) && h.precip >= 0.5);
    const total = wet.reduce((s, h) => s + h.precip, 0);
    if (total >= HEAVY_MM) found.push({ name: "heavy rain", from: wet[0], hits: wet });
    else if (near) add("rain", (h) => !isSnow(h) && h.pop >= (t?.rainLikely ?? 70) && h.precip >= 0.5);
    add("strong winds", (h) => h.gust >= 60, (hs) => `Gusts up to ${fmtWind(Math.max(...hs.map((h) => h.gust)), units)}.`);
    if (near) add("fog", (h) => newFog(h, pastHours(w, h)));
    if (t) add("extreme heat", (h) => h.feels >= t.extremeHeat, (hs) => `Feels like ${fmtTemp(Math.max(...hs.map((h) => h.feels)), units)}.`);
    add("bitter cold", (h) => h.feels <= cold, (hs) => `Feels like ${fmtTemp(Math.min(...hs.map((h) => h.feels)), units)}.`);
    add("unhealthy air", (h) => worseAir(h, pastHours(w, h), 151, true), (hs) => `AQI up to ${Math.round(Math.max(...hs.map((h) => h.aqi!)))}.`);

    if (!found.length) continue;
    const top = found.slice(0, 2);
    const first = top.reduce((a, b) => (localStamp(b.from.time) < localStamp(a.from.time) ? b : a)).from;
    const hour = Number(first.time.slice(11, 13));
    const names = top.map((f) => f.name).join(" and ");
    const from = localStamp(first.time) > nowStampValue + 30 ? `From ${fmtTime(first.time, h12, true)}.` : "Under way now.";
    out.push({
      date,
      when: d === 0 ? (hour >= 18 ? "Tonight" : "Today") : d === 1 ? "Tomorrow" : WEEKDAY[dayOfWeek(date)],
      soon: d < 2,
      title: names.charAt(0).toUpperCase() + names.slice(1),
      detail: [from, ...found.map((f) => f.note?.(f.hits)).filter(Boolean)].join(" "),
      kinds: found.map((f) => KIND[f.name]),
      offset: d,
      found,
    });
  }
  return out;
}

const plain = ({ date, when, soon, title, detail, kinds }: Coming): Coming => ({ date, when, soon, title, detail, kinds });

export function comingUp(w: Weather, country: string, units: Units, h12: boolean, nowStampValue: number, sensitive: Sensitivity[] = []): Coming[] {
  return days(w, country, units, h12, nowStampValue, sensitive).slice(0, MAX_ITEMS).map(plain);
}

/**
 * The same, for showing as a list: days in a row with the same news become one entry, so it isn't said
 * three times. Figures such as gusts or air quality are the worst across all of those days.
 */
export function comingUpGrouped(w: Weather, country: string, units: Units, h12: boolean, nowStampValue: number, sensitive: Sensitivity[] = []): Coming[] {
  const runs: ReturnType<typeof days>[] = [];
  for (const item of days(w, country, units, h12, nowStampValue, sensitive)) {
    const run = runs[runs.length - 1];
    const last = run?.[run.length - 1];
    if (last && last.title === item.title && item.offset === last.offset + 1) run.push(item);
    else runs.push([item]);
  }
  return runs.slice(0, MAX_ITEMS).map((run) => {
    const first = run[0];
    if (run.length === 1) return plain(first);
    const end = run[run.length - 1].when;
    const until = end === "Tomorrow" ? "tomorrow" : end;
    const notes = first.found.map((f) => f.note?.(run.flatMap((i) => i.found.filter((x) => x.name === f.name).flatMap((x) => x.hits))));
    return {
      ...plain(first),
      when: `${first.when} ${run.length === 2 ? "and" : "to"} ${until}`,
      detail: [first.detail.match(/^(Under way now\.|From [^.]*\.)/)?.[0], ...notes].filter(Boolean).join(" "),
    };
  });
}
