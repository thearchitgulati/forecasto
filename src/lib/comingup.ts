// What's worth knowing over the next few days, from the live forecast. Empty when there is nothing:
// the app then says nothing rather than filling the space.

import type { Hour, Units, Weather } from "./types";
import { thresholdsFor } from "./regions";
import { fogLevel } from "./fog";
import { iceRisk, isSnow } from "./snow";
import { dayOfWeek, fmtTemp, fmtTime, fmtWind, localStamp, stampToLocal } from "./format";

export type Coming = {
  date: string;
  /** "Today", "Tonight", "Tomorrow" or a weekday. */
  when: string;
  soon: boolean; // today or tomorrow
  title: string; // "Heavy rain and strong winds"
  detail: string; // "From 2 AM. Gusts up to 87 km/h."
};

const DAYS_AHEAD = 4;
const MAX_ITEMS = 3;
const HEAVY_MM = 20; // over a day
const SNOW_MM = 1; // water equivalent over a day, about 1 cm of snow: less is a flurry
const EXTREME_COLD: Record<string, number> = { CA: -25, US: -18, GB: -5, AU: 0, IN: 5 };
const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function comingUp(w: Weather, country: string, units: Units, h12: boolean, nowStampValue: number): Coming[] {
  const t = thresholdsFor(country);
  const cold = EXTREME_COLD[country.toUpperCase()] ?? -18;
  const today = stampToLocal(nowStampValue).slice(0, 10);
  const start = localStamp(`${today}T00:00`);
  const out: Coming[] = [];

  for (let d = 0; d < DAYS_AHEAD && out.length < MAX_ITEMS; d++) {
    const date = stampToLocal(start + d * 1440).slice(0, 10);
    const hours = w.hourly.filter((h) => h.time.startsWith(date) && localStamp(h.time) >= nowStampValue - 30);
    const found: { name: string; from: Hour; note?: string }[] = [];
    const add = (name: string, match: (h: Hour) => boolean, note?: (hs: Hour[]) => string) => {
      const hs = hours.filter(match);
      if (hs.length) found.push({ name, from: hs[0], note: note?.(hs) });
    };
    const near = d < 2; // fog and everyday rain are only worth forecasting a day ahead

    add("thunderstorms", (h) => h.code >= 95);
    add("freezing rain", (h) => iceRisk(h, w.hourly) === "freezing-rain");
    if (hours.filter(isSnow).reduce((s, h) => s + h.precip, 0) >= SNOW_MM) add("snow", isSnow);
    add("ice", (h) => iceRisk(h, w.hourly) === "icy");
    const wet = hours.filter((h) => !isSnow(h) && h.precip >= 0.5);
    const total = wet.reduce((s, h) => s + h.precip, 0);
    if (total >= HEAVY_MM) found.push({ name: "heavy rain", from: wet[0] });
    else if (near) add("rain", (h) => !isSnow(h) && h.pop >= 60 && h.precip >= 0.5);
    add("strong winds", (h) => h.gust >= 60, (hs) => `Gusts up to ${fmtWind(Math.max(...hs.map((h) => h.gust)), units)}.`);
    if (near) add("fog", (h) => fogLevel(h) !== null);
    if (t) add("extreme heat", (h) => h.feels >= t.extremeHeat, (hs) => `Feels like ${fmtTemp(Math.max(...hs.map((h) => h.feels)), units)}.`);
    add("bitter cold", (h) => h.feels <= cold, (hs) => `Feels like ${fmtTemp(Math.min(...hs.map((h) => h.feels)), units)}.`);
    add("unhealthy air", (h) => (h.aqi ?? 0) >= 151, (hs) => `AQI up to ${Math.round(Math.max(...hs.map((h) => h.aqi!)))}.`);

    if (!found.length) continue;
    const top = found.slice(0, 2);
    const first = top.reduce((a, b) => (localStamp(b.from.time) < localStamp(a.from.time) ? b : a)).from;
    const hour = Number(first.time.slice(11, 13));
    const names = top.map((f) => f.name).join(" and ");
    const from = localStamp(first.time) > nowStampValue + 30 ? `From ${fmtTime(first.time, h12, true)}.` : "Now.";
    out.push({
      date,
      when: d === 0 ? (hour >= 18 ? "Tonight" : "Today") : d === 1 ? "Tomorrow" : WEEKDAY[dayOfWeek(date)],
      soon: d < 2,
      title: names.charAt(0).toUpperCase() + names.slice(1),
      detail: [from, ...found.map((f) => f.note).filter(Boolean)].join(" "),
    });
  }
  return out;
}
