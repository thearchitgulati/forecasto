// The assistant: ready-made questions answered from the live forecast and the same rules as the
// rest of the app. No AI, so it cannot invent anything, and there is no free typing.

import type { Hour, Prefs, Units, Weather } from "./types";
import { evaluate, returnForecast } from "./engine";
import { thresholdsFor } from "./regions";
import { verdict } from "./verdict";
import { comingUp } from "./comingup";
import { suggest, hasActivities, type ActivityPrefs } from "./activities";
import { fmtTemp, fmtTime, localStamp, nowStamp, stampToLocal } from "./format";

export type QuestionId = "wear" | "umbrella" | "leave" | "home" | "tomorrow" | "ahead" | "air" | "activity";

export const QUESTIONS: Record<QuestionId, string> = {
  leave: "Should I leave earlier or later?",
  home: "Anything for my trip home?",
  wear: "What should I wear?",
  umbrella: "Do I need an umbrella?",
  ahead: "Anything coming up?",
  tomorrow: "How does tomorrow look?",
  air: "Is the air okay?",
  activity: "When should I go out?",
};

export type AskContext = {
  w: Weather;
  work: Weather | null;
  prefs: Prefs;
  activities: ActivityPrefs;
  country: string;
  units: Units;
  h12: boolean;
  now: number;
};

/** The questions worth offering right now. */
export function questionsFor(c: AskContext): QuestionId[] {
  const hour = new Date(c.now + c.w.utcOffsetSeconds * 1000).getUTCHours();
  const first: QuestionId[] = hour < 12 ? ["leave", "wear", "umbrella", "home"] : hour < 19 ? ["home", "umbrella", "tomorrow", "wear"] : ["tomorrow", "ahead", "wear", "umbrella"];
  const all: QuestionId[] = [...first, "ahead", "leave", "home", "tomorrow", "air", "activity"];
  return [...new Set(all)].filter((q) => (q !== "activity" || hasActivities(c.activities)) && (q !== "air" || c.w.aqiAvailable));
}

/** The trip hours still ahead: today's, or tomorrow's once today's have passed. */
function trips(c: AskContext) {
  const nowS = nowStamp(c.w.utcOffsetSeconds, c.now);
  const today = stampToLocal(nowS).slice(0, 10);
  const tomorrow = stampToLocal(localStamp(`${today}T00:00`) + 1440).slice(0, 10);
  const home = returnForecast(c.w, c.work);
  const hourAt = (w: Weather, date: string, hm: string) => w.hourly.find((h) => h.time === `${date}T${hm.slice(0, 2)}:00`);
  const later = (date: string, hm: string) => localStamp(`${date}T${hm}`) >= nowS - 30;
  const date = later(today, c.prefs.ret) ? today : tomorrow;
  return {
    nowS,
    date,
    day: date === today ? "today" : "tomorrow",
    out: later(date, c.prefs.leave) ? hourAt(c.w, date, c.prefs.leave) : undefined,
    back: hourAt(home, date, c.prefs.ret),
    home,
    tomorrow,
  };
}

export function answer(q: QuestionId, c: AskContext): string {
  const t = thresholdsFor(c.country, c.prefs.sensitive);
  if (!t) return "I can only answer for the US, Canada, the UK, Australia and India so far.";
  const x = trips(c);
  const at = (h: Hour) => fmtTime(h.time, c.h12, true);
  const temp = (v: number) => fmtTemp(v, c.units);
  const hours = [x.out, x.back].filter((h): h is Hour => !!h);
  if (!hours.length && q !== "ahead" && q !== "activity") return "I don’t have the forecast for your trips yet. Try refreshing.";
  const read = (h: Hour, w: Weather) => verdict(h, c.country, w.hourly, c.prefs.sensitive).text;
  const rec = () => evaluate(c.w, c.prefs, c.country, c.units, c.h12, c.now, c.work)?.recommendations[0];

  switch (q) {
    case "wear": {
      const low = Math.min(...hours.map((h) => h.feels));
      const high = Math.max(...hours.map((h) => h.feels));
      const what = low <= t.carryJacket ? "Wear a warm jacket" : high >= t.hotRide ? "Dress light and carry water" : high - low >= 8 ? "Bring a layer for the cooler trip" : "Everyday clothes will do";
      const wet = hours.some((h) => h.pop >= t.rainPossible) ? " Take something waterproof too." : "";
      return `${what}. It feels like ${temp(low)}${temp(low) === temp(high) ? "" : ` to ${temp(high)}`} on your trips ${x.day}.${wet}`;
    }
    case "umbrella": {
      const peak = hours.reduce((m, h) => (h.pop > m.pop ? h : m));
      if (peak.pop < t.rainPossible) return `No. The chance of rain on your trips ${x.day} is ${peak.pop}% at most.`;
      return `Yes. There’s a ${peak.pop}% chance around ${at(peak)} ${x.day}.`;
    }
    case "home": {
      if (!x.back) return "I don’t have the forecast for your trip home yet.";
      const v = read(x.back, x.home);
      return `${v === "Looks fine" ? "Looks fine" : v}: ${temp(x.back.temp)}, ${x.back.pop}% chance of rain at ${at(x.back)} ${x.day}.`;
    }
    case "leave": {
      const r = rec();
      if (r) return r.detail;
      const h = x.out ?? hours[0];
      return `No need to change. ${at(h)} ${x.day} looks fine.`;
    }
    case "tomorrow": {
      const d = c.w.daily.find((v) => v.date === x.tomorrow);
      if (!d) return "I don’t have tomorrow’s forecast yet.";
      const big = comingUp(c.w, c.country, c.units, c.h12, x.nowS).find((i) => i.date === x.tomorrow);
      return `${temp(d.min)} to ${temp(d.max)}, ${d.pop}% chance of rain.${big ? ` ${big.title}: ${big.detail.charAt(0).toLowerCase()}${big.detail.slice(1)}` : " Nothing that should change your plans."}`;
    }
    case "ahead": {
      const items = comingUp(c.w, c.country, c.units, c.h12, x.nowS);
      return items.length ? items.map((i) => `${i.when}: ${i.title.toLowerCase()}. ${i.detail}`).join(" ") : "Nothing in the next few days that should change your plans.";
    }
    case "air": {
      const now = c.w.current.aqi;
      if (now === null) return "I don’t have an air reading here.";
      const level = now <= 50 ? "good" : now <= 100 ? "fair" : now <= 150 ? "poor for sensitive people" : "unhealthy";
      return `It’s ${level} right now (AQI ${Math.round(now)}).${now >= t.aqi ? " Keep hard effort outdoors short." : ""}`;
    }
    case "activity": {
      const s = suggest(c.w, c.activities, c.country, c.units, c.h12, x.nowS, c.prefs.sensitive);
      return s.length ? s.map((i) => `${i.headline} ${i.detail}`).join(" ") : "Add an activity in Settings and I’ll pick a time.";
    }
  }
}
