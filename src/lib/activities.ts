// Best time for a run, dog walk or ride, from the live forecast only. Separate from the commute rules.

import type { Hour, Sensitivity, Units, Weather } from "./types";
import { thresholdsFor, type Personal } from "./regions";
import { fogLevel } from "./fog";
import { iceRisk, isSnow } from "./snow";
import { fmtTemp, fmtTime, localStamp, stampToLocal } from "./format";

export type Activity = "run" | "dog" | "cycle";
export type Slot = "morning" | "midday" | "evening";
/** The usual times picked for each activity. No times means the activity isn't added. */
export type ActivityPrefs = Partial<Record<Activity, Slot[]>>;

export const ACTIVITIES: { id: Activity; label: string; verb: string; noun: string }[] = [
  { id: "run", label: "Running", verb: "Run", noun: "a run" },
  { id: "dog", label: "Dog walk", verb: "Walk the dog", noun: "a dog walk" },
  { id: "cycle", label: "Cycling", verb: "Ride", noun: "a ride" },
];
/** Hours an outing can start in. */
export const SLOTS: { id: Slot; label: string; hours: number[] }[] = [
  { id: "morning", label: "Morning", hours: [5, 6, 7, 8] },
  { id: "midday", label: "Midday", hours: [11, 12, 13] },
  { id: "evening", label: "Evening", hours: [17, 18, 19, 20] },
];

export const hasActivities = (p: ActivityPrefs) => ACTIVITIES.some((a) => p[a.id]?.length);

type Block = "thunderstorms" | "snow" | "ice" | "rain" | "dense fog" | "very unhealthy air" | "extreme heat" | "strong gusts";

/** Why this hour is ruled out, or null when it isn't. */
export function blockedBy(h: Hour, hours: Hour[], activity: Activity, t: Personal): Block | null {
  if (h.code >= 95) return "thunderstorms";
  if (activity !== "dog") {
    if (iceRisk(h, hours)) return "ice";
    if (isSnow(h)) return "snow";
    if (fogLevel(h) === "dense") return "dense fog";
  }
  if (h.pop >= t.rainLikely) return isSnow(h) ? "snow" : "rain";
  if ((h.aqi ?? 0) >= (t.aqi < 151 ? 151 : 201)) return "very unhealthy air";
  if (h.feels >= t.extremeHeat) return "extreme heat";
  if (activity === "cycle" && h.gust >= 50) return "strong gusts";
  return null;
}

/** In the dark, the hour nearest daylight: the later one in the morning, the earlier one after noon. */
const darkness = (h: Hour) => {
  if (h.isDay) return 0;
  const hour = Number(h.time.slice(11, 13));
  return hour < 12 ? 24 - hour : hour;
};

/** Lower is better, compared left to right: rain, air, daylight, comfort, wind. */
const rank = (h: Hour) => [
  Math.floor(h.pop / 20),
  h.aqi === null ? 1 : Math.floor(h.aqi / 50),
  darkness(h),
  Math.floor(Math.abs(h.feels - 17) / 5),
  Math.floor(h.gust / 15),
];
function better(a: Hour, b: Hour) {
  const x = rank(a);
  const y = rank(b);
  const i = x.findIndex((v, k) => v !== y[k]);
  return i < 0 ? 0 : x[i] - y[i];
}
const best = (hs: Hour[]) => (hs.length ? [...hs].sort(better)[0] : null);

export type Suggestion = { activity: Activity; headline: string; detail: string };

const DAY = 24 * 60;

export function suggest(w: Weather, prefs: ActivityPrefs, country: string, units: Units, h12: boolean, nowStampValue: number, sensitive: Sensitivity[] = []): Suggestion[] {
  const t = thresholdsFor(country, sensitive);
  if (!t) return [];
  const today = stampToLocal(nowStampValue).slice(0, 10);
  const tomorrow = stampToLocal(localStamp(`${today}T00:00`) + DAY).slice(0, 10);
  const at = (h: Hour) => fmtTime(h.time, h12, true);
  const out: Suggestion[] = [];

  for (const a of ACTIVITIES) {
    const slots = SLOTS.filter((s) => prefs[a.id]?.includes(s.id));
    if (!slots.length) continue;
    const wanted = slots.flatMap((s) => s.hours);
    const on = (date: string) =>
      w.hourly.filter((h) => h.time.startsWith(date) && wanted.includes(Number(h.time.slice(11, 13))) && localStamp(h.time) >= nowStampValue - 30);
    const open = (hs: Hour[]) => hs.filter((h) => !blockedBy(h, w.hourly, a.id, t));

    let day = "Today";
    let hours = on(today);
    if (!hours.length) {
      day = "Tomorrow";
      hours = on(tomorrow);
    }
    if (!hours.length) continue;
    const h = best(open(hours));

    if (!h) {
      // Name the reason that rules out the most hours.
      const why = hours.map((x) => blockedBy(x, w.hourly, a.id, t)!);
      const main = why.reduce((m, r) => (why.filter((x) => x === r).length > why.filter((x) => x === m).length ? r : m));
      const next = day === "Today" ? best(open(on(tomorrow))) : null;
      out.push({
        activity: a.id,
        headline: `Not a good ${day === "Today" ? "day" : "day tomorrow"} for ${a.noun}.`,
        detail: `${main.charAt(0).toUpperCase() + main.slice(1)} in your usual times.${next ? ` Tomorrow ${at(next)} looks better.` : ""}`,
      });
      continue;
    }

    const air = h.aqi === null ? "" : h.aqi <= 50 ? "good air" : h.aqi <= 100 ? "fair air" : h.aqi <= 150 ? "air poor for some" : "";
    const facts = [h.pop < 20 ? "Dry" : `${h.pop}% chance of rain`, `feels ${fmtTemp(h.feels, units)}`, air].filter(Boolean).join(", ");
    const cautions: string[] = [];
    if (h.pop >= t.rainPossible) cautions.push("Rain is possible.");
    if ((h.aqi ?? 0) >= t.aqi) cautions.push((h.aqi ?? 0) >= 151 ? "The air is unhealthy, so take it easy." : "The air may bother you, so take it easy.");
    if (a.id === "dog" && iceRisk(h, w.hourly)) cautions.push("Paths may be icy.");
    if (a.id === "dog" && h.isDay && h.temp >= 25) cautions.push("Pavement may be hot for paws.");
    const notes = h.isDay ? cautions : [...cautions, "It will be dark."];
    const when = `${day === "Today" ? "" : "Tomorrow, "}${day === "Today" ? a.verb : a.verb.toLowerCase()} around ${at(h)}.`;
    out.push({
      activity: a.id,
      headline: cautions.length ? `${day === "Today" ? "" : "Tomorrow: "}${at(h)} is your best bet for ${a.noun}.` : when,
      detail: [`${facts}.`, ...notes].join(" "),
    });
  }
  return out;
}
