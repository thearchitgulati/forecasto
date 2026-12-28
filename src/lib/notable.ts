// What about an outing is worth saying. A warning that is always on says nothing, so we speak only
// for danger, for a temperature that stands out from the past week, or for something arriving.
// Past days only decide whether to speak; everything said comes from the live forecast.

import type { Hour, Prefs, Recommendation, Units, Weather } from "./types";
import { returnForecast, type EngineResult } from "./engine";
import { thresholdsFor } from "./regions";
import { fogLevel } from "./fog";
import { verdict, type Verdict } from "./verdict";
import { iceRisk, isSnow } from "./snow";
import { fmtTemp, fmtTime, fmtWind, localStamp, dayOfWeek, stampToLocal } from "./format";
import { addDays, retDate } from "./shift";

export type Kind = "ice" | "storm" | "gale" | "snow" | "downpour" | "heat" | "freeze" | "fog" | "rain" | "colder" | "warmer" | "wind" | "air";
export type Leg = "leave" | "ret";

export type Notable = {
  kind: Kind;
  danger: boolean;
  leg: Leg;
  hour: Hour;
  /** What and when, as a short sentence without the full stop. */
  text: string;
  /** What it changes, when that isn't obvious. */
  tip: string;
  /** True once `text` gives the whole rain window rather than one hour. */
  windowed?: boolean;
};

/** Most serious first: the first one found leads the message. */
const ORDER: Kind[] = ["ice", "storm", "gale", "snow", "downpour", "heat", "freeze", "fog", "rain", "colder", "warmer", "wind", "air"];

export const TITLE: Record<Kind, string> = {
  ice: "Ice",
  storm: "Storms",
  gale: "Strong winds",
  snow: "Snow",
  downpour: "Heavy rain",
  heat: "Extreme heat",
  freeze: "Bitter cold",
  fog: "Fog",
  rain: "Rain",
  colder: "Colder",
  warmer: "Warmer",
  wind: "Windy",
  air: "Worse air",
};

/** The engine's scenarios that already describe each kind, with fuller advice. */
const SCENARIO: Partial<Record<Kind, string[]>> = {
  ice: ["I1"],
  storm: ["T1"],
  gale: ["W2", "W3"],
  snow: ["S1"],
  downpour: ["R5"],
  heat: ["H1", "H2"],
  fog: ["F1"],
  rain: ["R1", "R2", "R3"],
  wind: ["W2"],
  air: ["A2"],
};

/** Hours looked at on a day that isn't one of the usual ones. */
const FREE_DAY = ["08:00", "13:00", "18:00"];

const hourAt = (f: Weather, date: string, hm: string) => f.hourly.find((h) => h.time === `${date}T${hm.slice(0, 2)}:00`);

/** The same hour on each of the seven days before, newest first. */
export const pastHours = (f: Weather, h: Hour) =>
  [1, 2, 3, 4, 5, 6, 7].map((n) => hourAt(f, addDays(h.time.slice(0, 10), -n), h.time.slice(11, 16))).filter((x): x is Hour => !!x);

/** 0 for air that's fine for this person, rising with each worse band. */
export const airLevel = (a: number | null, limit: number) => (a === null || a < limit ? 0 : a > 300 ? 3 : a > 200 ? 2 : 1);

/**
 * Worse air than the week's usual and than the day before: air that drifts over a line and back isn't
 * news. With no history to compare against, any air over the limit counts when `unknown` is true.
 */
export function worseAir(h: Hour, past: Hour[], limit: number, unknown = false): boolean {
  const usual = past.map((x) => x.aqi).filter((a): a is number => a !== null).sort((a, b) => a - b);
  if (usual.length < 3) return unknown && airLevel(h.aqi, limit) > 0;
  return airLevel(h.aqi, limit) > airLevel(usual[Math.floor(usual.length / 2)], limit) && (!past[0] || airLevel(h.aqi, limit) > airLevel(past[0].aqi, limit));
}

/** Fog is news when it is dense, or wasn't there at this hour the day before. */
export function newFog(h: Hour, past: Hour[]): boolean {
  const fog = fogLevel(h);
  return !!fog && (fog === "dense" || !past[0] || !fogLevel(past[0]));
}

/** Everything that stands out about one hour out of doors. `f` is that place's forecast. */
export function judgeHour(
  h: Hour,
  f: Weather,
  prefs: Prefs,
  country: string,
  units: Units,
  h12: boolean,
  { leg = "leave" as Leg, dryStart = false, aqiAvailable = f.aqiAvailable, nowS = undefined as number | undefined } = {},
): Notable[] {
  const t = thresholdsFor(country, prefs.sensitive);
  if (!t) return [];
  const has = (m: Prefs["modes"][number]) => prefs.modes.includes(m);
  const exposed = has("bike") || has("walk");
  const found: Notable[] = [];
  const wet = !isSnow(h) && h.pop >= t.rainLikely;
  const at = fmtTime(h.time, h12, true);
  const day = h.time.slice(0, 10);
  // The same hour on each of the seven days before, newest first.
  const past = [1, 2, 3, 4, 5, 6, 7].map((n) => hourAt(f, addDays(day, -n), h.time.slice(11, 16))).filter((x): x is Hour => !!x);
  const add = (kind: Kind, danger: boolean, text: string, tip = "") => found.push({ kind, danger, leg, hour: h, text, tip });

  const ice = iceRisk(h, f.hourly);
  if (ice) add("ice", true, ice === "freezing-rain" ? `Freezing rain at ${at}` : `May be icy at ${at}`, has("bike") ? "Avoid riding if you can." : "Watch your step.");
  if (h.code >= 95) add("storm", true, `Thunderstorms around ${at}`, "Wait them out if you can.");
  if (h.gust >= 60) add("gale", true, `Gusts of ${fmtWind(h.gust, units)} at ${at}`, "Allow extra time.");
  if (isSnow(h)) add("snow", true, `Snow at ${at}`, "Allow extra time.");
  else if (h.precip >= 7) add("downpour", true, `Heavy rain at ${at}`, "Allow extra time.");
  if (h.feels >= t.extremeHeat) add("heat", true, `Feels like ${fmtTemp(h.feels, units)} at ${at}`, "Go earlier or later if you can.");
  if (h.feels <= -20) add("freeze", true, `Feels like ${fmtTemp(h.feels, units)} at ${at}`, "Cover all skin.");

  const fog = fogLevel(h);
  if (fog && (fog === "dense" || !past[0] || !fogLevel(past[0])))
    add("fog", fog === "dense", fog === "dense" ? `Dense fog at ${at}` : `Fog at ${at}`, has("bike") ? "Use lights." : has("car") ? "Use low beams." : "");

  const afterDrySpell = past.length >= 3 && past.slice(0, 3).every((x) => x.precip < 0.2);
  // Rain that turns up only for the way home is the one most easily missed.
  const onlyLater = leg === "ret" && dryStart;
  if (wet && (afterDrySpell || onlyLater))
    add(
      "rain",
      false,
      onlyLater ? `Dry when you leave, rain likely at ${at}` : `Rain likely at ${at}, the first in a few days`,
      has("bike") ? "Pack waterproofs." : has("car") && !has("walk") && !has("transit") ? "Allow extra time." : "Take an umbrella.",
    );

  if (past.length >= 3) {
    const feels = past.map((x) => x.feels).sort((a, b) => a - b);
    const mid = feels.length % 2 ? feels[(feels.length - 1) / 2] : (feels[feels.length / 2 - 1] + feels[feels.length / 2]) / 2;
    const diff = h.feels - mid;
    if (Math.abs(diff) >= 4 && (h.feels <= feels[0] - 2 || h.feels >= feels[feels.length - 1] + 2)) {
      const kind = diff < 0 ? "colder" : "warmer";
      const sinceDayBefore = h.feels - past[0].feels;
      // Compare with the day before when it tells the same story: people remember how that felt.
      const useDayBefore = Math.sign(sinceDayBefore) === Math.sign(diff) && Math.abs(sinceDayBefore) >= 4;
      const gap = Math.abs(useDayBefore ? sinceDayBefore : diff);
      const degrees = Math.round(units.temp === "f" ? gap * 1.8 : gap);
      const today = nowS === undefined ? null : stampToLocal(nowS).slice(0, 10);
      const before = today === day ? "yesterday" : today && addDays(today, 1) === day ? "today" : "the day before";
      add(kind, false, `${degrees}° ${kind} than ${useDayBefore ? before : "this week"} at ${at}`);
    }
  }

  if (h.gust >= 40 && h.gust < 60 && past.length >= 3 && h.gust >= Math.max(...past.map((x) => x.gust)) + 10)
    add("wind", false, `Gusts of ${fmtWind(h.gust, units)} at ${at}, the strongest this week`, has("bike") ? "Allow extra time." : "");

  if (exposed && aqiAvailable && worseAir(h, past, t.aqi))
    add("air", false, `Worse air at ${at} (AQI ${h.aqi})`, "A mask helps.");
  return found.sort((a, b) => Number(b.danger) - Number(a.danger) || ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
}

export function notable(
  w: Weather,
  prefs: Prefs,
  country: string,
  units: Units,
  h12: boolean,
  /** The date the outing starts. */
  date: string,
  work: Weather | null = null,
  /** When given, trips that have already happened are left out. */
  nowS?: number,
): Notable[] {
  const t = thresholdsFor(country, prefs.sensitive);
  if (!t) return [];

  const outings: { leg: Leg; f: Weather; h: Hour | undefined }[] = prefs.days.includes(dayOfWeek(date))
    ? [
        { leg: "leave", f: w, h: hourAt(w, date, prefs.leave) },
        { leg: "ret", f: returnForecast(w, work), h: hourAt(returnForecast(w, work), retDate(date, prefs), prefs.ret) },
      ]
    : FREE_DAY.map((hm) => ({ leg: "leave" as const, f: w, h: hourAt(w, date, hm) }));

  const found: Notable[] = [];
  let dryStart = false;
  for (const { leg, f, h } of outings) {
    if (!h) continue;
    const wet = !isSnow(h) && h.pop >= t.rainLikely;
    // Judged even once that trip has gone, so rain saved up for the way home is still spotted.
    if (leg === "leave") dryStart = !wet;
    if (nowS !== undefined && localStamp(h.time) + 60 <= nowS) continue;
    found.push(...judgeHour(h, f, prefs, country, units, h12, { leg, dryStart, aqiAvailable: w.aqiAvailable, nowS }));
  }

  // One entry per kind, the earlier trip's first.
  const once = found.filter((n, i) => found.findIndex((x) => x.kind === n.kind) === i);
  return once.sort((a, b) => Number(b.danger) - Number(a.danger) || ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
}

const TONE: Record<Kind, Verdict["tone"]> = {
  ice: "cold", storm: "rain", gale: "wind", snow: "cold", downpour: "rain", heat: "hot", freeze: "cold", fog: "fog", rain: "rain", colder: "cold", warmer: "hot", wind: "wind", air: "fog",
};

/**
 * The short label for one trip, from the same judgement as the headline: danger first, then rain, then
 * whatever stands out. Ordinary cold, heat or wind is named as ordinary, so it never reads as a warning
 * the headline missed.
 */
export function tripRead(h: Hour, f: Weather, prefs: Prefs, country: string, units: Units, h12: boolean): Verdict {
  const found = judgeHour(h, f, prefs, country, units, h12);
  const base = verdict(h, country, f.hourly, prefs.sensitive);
  const top = found[0];
  if (top?.danger) return { text: TITLE[top.kind], tone: TONE[top.kind] };
  if (base.tone === "rain") return base;
  if (top) return { text: TITLE[top.kind], tone: TONE[top.kind] };
  const usual = ["Cold", "Hot", "Gusty", "Foggy"].includes(base.text) && pastHours(f, h).length >= 3;
  return usual ? { text: `${base.text}, as usual`, tone: "ok" } : base;
}

/** Says when the rain starts and stops, in place of the one hour it was spotted in. */
export const withRain = (list: Notable[], line: string | null): Notable[] =>
  line ? list.map((n) => (n.kind === "rain" ? { ...n, text: line.replace(/\.$/, ""), windowed: true } : n)) : list;

export const sentence = (n: Notable) => [`${n.text}.`, n.tip].filter(Boolean).join(" ");

/**
 * The advice worth showing for what stands out. Where a scenario already covers the lead item its fuller
 * wording is used; everything else gets one line each. Empty when nothing stands out.
 */
export function brief(result: EngineResult, list: Notable[], units: Units, h12: boolean): Recommendation[] {
  return list.slice(0, 3).map((n, i) => {
    const known = i === 0 ? result.recommendations.find((r) => SCENARIO[n.kind]?.includes(r.id)) : undefined;
    if (known) return n.windowed ? { ...known, detail: sentence(n) } : known;
    const temperature = n.kind === "colder" || n.kind === "warmer" || n.kind === "heat" || n.kind === "freeze";
    return {
      id: `N${ORDER.indexOf(n.kind) % 10}`,
      priority: n.danger ? 0 : 1,
      headline: `${TITLE[n.kind]} ${result.target}.`,
      emphasis: TITLE[n.kind],
      detail: sentence(n),
      footer: temperature ? { label: "Feels like", value: fmtTemp(n.hour.feels, units) } : { label: "When", value: fmtTime(n.hour.time, h12, true) },
    };
  });
}
