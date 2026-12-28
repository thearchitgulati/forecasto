// The one thing most worth showing about the next 12 hours, from the live forecast. Null when
// nothing stands out: the app then shows daylight instead of inventing something to say.

import type { Hour, Sensitivity, Units, Weather } from "./types";
import { thresholdsFor } from "./regions";
import { fmtVisibility, fogLevel } from "./fog";
import { iceRisk, isSnow } from "./snow";
import { fmtTemp, fmtTime, fmtWind, localStamp, nowStamp } from "./format";

export type HighlightKind = "storm" | "ice" | "snow" | "rain" | "fog" | "wind" | "heat" | "cold" | "air" | "uv";

export type Highlight = {
  kind: HighlightKind;
  label: string; // "Rain"
  title: string; // "Rain likely from 3 PM"
  note: string; // "Up to 80% chance"
  /** One per hour: height 0–1, and whether that hour has the thing. */
  bars: { time: string; height: number; hit: boolean }[];
};

const HOURS = 12;
const GUSTY = 60; // km/h, as in "Coming up"
const HIGH_UV = 6;

type Candidate = {
  kind: HighlightKind;
  label: string;
  name: string;
  hit: (h: Hour) => boolean;
  height: (h: Hour) => number;
  note: (hits: Hour[]) => string;
};

export function highlight(w: Weather, country: string, units: Units, h12: boolean, sensitive: Sensitivity[] = [], now = Date.now()): Highlight | null {
  const t = thresholdsFor(country, sensitive);
  if (!t) return null;
  const from = Math.floor(nowStamp(w.utcOffsetSeconds, now) / 60) * 60;
  const hours = w.hourly.filter((h) => localStamp(h.time) >= from).slice(0, HOURS);
  if (!hours.length) return null;

  const max = (hs: Hour[], f: (h: Hour) => number) => Math.max(...hs.map(f));
  const min = (hs: Hour[], f: (h: Hour) => number) => Math.min(...hs.map(f));
  const chance = (hs: Hour[]) => `Up to ${max(hs, (h) => h.pop)}% chance`;
  const feels = (v: number) => `Feels like ${fmtTemp(v, units)}`;
  const spread = (f: (h: Hour) => number) => {
    const lo = min(hours, f);
    const span = max(hours, f) - lo || 1;
    return (h: Hour) => 0.25 + (0.75 * (f(h) - lo)) / span;
  };

  // In order of how much it matters: danger first, then what changes a trip, then comfort.
  const candidates: Candidate[] = [
    { kind: "storm", label: "Thunderstorms", name: "Thunderstorms", hit: (h) => h.code >= 95, height: (h) => h.pop / 100, note: chance },
    { kind: "ice", label: "Ice", name: "Ice possible", hit: (h) => iceRisk(h, w.hourly) !== null, height: spread((h) => -h.temp), note: (hs) => `Down to ${fmtTemp(min(hs, (h) => h.temp), units)}` },
    { kind: "snow", label: "Snow", name: "Snow", hit: isSnow, height: (h) => h.pop / 100, note: chance },
    { kind: "rain", label: "Rain", name: "Rain likely", hit: (h) => !isSnow(h) && h.pop >= t.rainPossible, height: (h) => h.pop / 100, note: chance },
    {
      kind: "fog", label: "Visibility", name: "Fog",
      hit: (h) => fogLevel(h) !== null,
      height: (h) => 1 - Math.min(h.visibility ?? 5000, 5000) / 5000,
      note: (hs) => {
        const seen = hs.flatMap((h) => (h.visibility === null ? [] : [h.visibility]));
        return seen.length ? `Down to ${fmtVisibility(Math.min(...seen), units)}` : "Take it slowly";
      },
    },
    { kind: "wind", label: "Wind gusts", name: "Strong gusts", hit: (h) => h.gust >= GUSTY, height: spread((h) => h.gust), note: (hs) => `Up to ${fmtWind(max(hs, (h) => h.gust), units)}` },
    { kind: "heat", label: "Heat", name: "Very hot", hit: (h) => h.feels >= t.hotRide, height: spread((h) => h.feels), note: (hs) => feels(max(hs, (h) => h.feels)) },
    { kind: "cold", label: "Cold", name: "Very cold", hit: (h) => h.feels <= t.tooColdToBike, height: spread((h) => -h.feels), note: (hs) => feels(min(hs, (h) => h.feels)) },
    { kind: "air", label: "Air quality", name: "Poor air", hit: (h) => (h.aqi ?? 0) >= t.aqi, height: spread((h) => h.aqi ?? 0), note: (hs) => `AQI up to ${Math.round(max(hs, (h) => h.aqi ?? 0))}` },
    { kind: "uv", label: "UV index", name: "Strong sun", hit: (h) => h.uv >= HIGH_UV, height: (h) => Math.min(h.uv / 11, 1), note: (hs) => `UV up to ${Math.round(max(hs, (h) => h.uv))}. Use sunscreen` },
  ];

  const found = candidates.find((c) => hours.some(c.hit));
  if (!found) return null;

  const first = hours.findIndex(found.hit);
  const clear = hours.findIndex((h, i) => i > first && !found.hit(h));
  const at = (h: Hour) => `${fmtTime(h.time, h12, true)}${h.time.slice(0, 10) !== hours[0].time.slice(0, 10) ? " tomorrow" : ""}`;
  const when = first > 0 ? `from ${at(hours[first])}` : clear > 0 ? `until ${at(hours[clear])}` : "for the next 12 hours";

  return {
    kind: found.kind,
    label: found.label,
    // Below the level we call "likely", say so.
    title: `${found.kind === "rain" && max(hours.filter(found.hit), (h) => h.pop) < t.rainLikely ? "Rain possible" : found.name} ${when}`,
    note: found.note(hours.filter(found.hit)),
    bars: hours.map((h) => ({ time: h.time, height: Math.max(0.08, Math.min(1, found.height(h))), hit: found.hit(h) })),
  };
}
