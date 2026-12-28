// The assistant: ready-made questions answered from the live forecast and the same rules as the
// rest of the app. No AI, so it cannot invent anything, and there is no free typing.

import type { Hour, Prefs, Units, Weather } from "./types";
import { DEFAULT_PREFS, evaluate, returnForecast } from "./engine";
import { thresholdsFor } from "./regions";
import { notable, sentence, tripRead, withRain } from "./notable";
import { outing, rainLine, swingLine } from "./windows";
import { comingUp, comingUpGrouped } from "./comingup";
import { suggest, hasActivities, type ActivityPrefs } from "./activities";
import { fmtTemp, fmtTime, localStamp, minutesOf, nowStamp, stampToLocal } from "./format";
import { addDays, isOvernight, retDate, shiftRunning } from "./shift";

export type QuestionId = "wear" | "umbrella" | "leave" | "home" | "today" | "tomorrow" | "ahead" | "air" | "activity";
/** The day the conversation is about. Follow-up questions stay on it until another day is asked for. */
export type Day = "today" | "tomorrow";

export const QUESTIONS: Record<QuestionId, string> = {
  leave: "Should I leave earlier or later?",
  home: "Anything for my trip home?",
  wear: "What should I wear?",
  umbrella: "Do I need an umbrella?",
  ahead: "Anything coming up?",
  today: "What about today?",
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

/** The questions about one particular day, as opposed to "what's ahead" or "right now". */
const DAILY: QuestionId[] = ["leave", "home", "wear", "umbrella"];

/** The question as worded in a conversation about that day. */
export function labelFor(q: QuestionId, day: Day): string {
  const text = QUESTIONS[q];
  return day === "tomorrow" && DAILY.includes(q) ? text.replace("?", " tomorrow?") : text;
}

/** The day the conversation is on once this has been asked. */
export const dayAfter = (q: QuestionId, day: Day): Day => (q === "today" || q === "tomorrow" ? q : day);

/** Where a conversation starts: today, or tomorrow once today's trips have passed. */
export const startingDay = (c: AskContext): Day => trips(c).day;

/** The questions worth offering right now. Ones already answered for this day drop out. */
export function questionsFor(c: AskContext, day: Day = startingDay(c), asked: string[] = []): QuestionId[] {
  const hour = new Date(c.now + c.w.utcOffsetSeconds * 1000).getUTCHours();
  const first: QuestionId[] =
    day !== startingDay(c)
      ? ["umbrella", "wear", "leave", "home"]
      : hour < 12 ? ["leave", "wear", "umbrella", "home"] : hour < 19 ? ["home", "umbrella", "tomorrow", "wear"] : ["tomorrow", "ahead", "wear", "umbrella"];
  const all: QuestionId[] = [...first, day === "today" ? "tomorrow" : "today", "ahead", "leave", "home", "air", "activity"];
  const offered = [...new Set(all)].filter(
    (q) =>
      (q !== "activity" || hasActivities(c.activities)) &&
      (q !== "air" || c.w.aqiAvailable) &&
      // No set trips, no questions about them.
      ((q !== "leave" && q !== "home") || c.prefs.commute !== false) &&
      // Today is only worth going back to while its trips are still ahead.
      (q !== "today" || (day === "tomorrow" && startingDay(c) === "today")) &&
      // Tomorrow drops out once the talk has moved there, but is always on the opening screen.
      (q !== "tomorrow" || day === "today" || !asked.length),
  );
  const fresh = offered.filter((q) => !asked.includes(labelFor(q, day)));
  return fresh.length ? fresh : offered;
}

/** The trip hours for a day. By default the ones still ahead. */
function trips(c: AskContext, want?: Day) {
  const nowS = nowStamp(c.w.utcOffsetSeconds, c.now);
  const today = stampToLocal(nowS).slice(0, 10);
  const tomorrow = stampToLocal(localStamp(`${today}T00:00`) + 1440).slice(0, 10);
  const home = returnForecast(c.w, c.work);
  const hourAt = (w: Weather, date: string, hm: string) => w.hourly.find((h) => h.time === `${date}T${hm.slice(0, 2)}:00`);
  const later = (date: string, hm: string) => localStamp(`${date}T${hm}`) >= nowS - 30;
  // A night shift still running is "today": its trip home is this morning.
  const yesterday = addDays(today, -1);
  const running = shiftRunning(nowS, c.prefs, 30);
  const tonight = running ? yesterday : today;
  const date = want === "tomorrow" ? tomorrow : want === "today" || running || later(retDate(today, c.prefs), c.prefs.ret) ? tonight : tomorrow;
  const day: Day = date === tomorrow ? "tomorrow" : "today";
  return {
    nowS,
    date,
    day,
    out: later(date, c.prefs.leave) ? hourAt(c.w, date, c.prefs.leave) : undefined,
    back: hourAt(home, retDate(date, c.prefs), c.prefs.ret),
    home,
    today,
    tomorrow,
  };
}

export function answer(q: QuestionId, c: AskContext, day?: Day): string {
  const t = thresholdsFor(c.country, c.prefs.sensitive);
  if (!t) return "I can only answer for the US, Canada, the UK, Australia and India so far.";
  const x = trips(c, day);
  const at = (h: Hour) => fmtTime(h.time, c.h12, true);
  const temp = (v: number) => fmtTemp(v, c.units);
  const trip = c.prefs.commute === false ? outing(c.w, c.prefs, x.date, null, x.nowS, false) : [x.out, x.back];
  const hours = trip.filter((h): h is Hour => !!h);
  if (!hours.length && DAILY.includes(q)) return "I don’t have the forecast for your trips yet. Try refreshing.";
  const read = (h: Hour, w: Weather) => tripRead(h, w, c.prefs, c.country, c.units, c.h12).text;
  // The same judgement as the headline, so an answer never disagrees with it.
  const prefs = c.prefs.modes.length ? c.prefs : { ...c.prefs, modes: DEFAULT_PREFS.modes };
  // Ask talks about "your trips", so it uses those times whatever the day.
  const commute = c.prefs.commute !== false;
  const hoursOn = (date: string) => outing(c.w, prefs, date, c.work, x.nowS, commute);
  const rainOn = (date: string) => rainLine(hoursOn(date), t, c.h12);
  const standsOut = (date: string) => withRain(notable(c.w, prefs, c.country, c.units, c.h12, date, c.work, x.nowS), rainOn(date));
  // Asking about tomorrow while today is still on: read the advice as of tomorrow's midnight.
  const ahead = x.day === "tomorrow" && startingDay(c) === "today";
  // For a night shift, read it once last night's trip home is over.
  const fromMinute = isOvernight(c.prefs) ? minutesOf(c.prefs.ret) + 61 : 0;
  const asOf = ahead ? ((localStamp(`${x.tomorrow}T00:00`) + fromMinute) * 60 - c.w.utcOffsetSeconds) * 1000 : c.now;
  const rec = () => {
    const r = evaluate(c.w, c.prefs, c.country, c.units, c.h12, asOf, c.work)?.recommendations[0];
    return r && ahead ? r.detail.replace(/today/g, "tomorrow").replace(/tonight/g, "tomorrow night") : r?.detail;
  };
  const daySummary = (date: string, name: Day) => {
    const d = c.w.daily.find((v) => v.date === date);
    if (!d) return `I don’t have ${name}’s forecast yet.`;
    const list = standsOut(date).slice(0, 2);
    const big = comingUp(c.w, c.country, c.units, c.h12, x.nowS, c.prefs.sensitive).find((i) => i.date === date && !i.kinds.every((k) => list.some((n) => n.kind === k)));
    const rain = list.some((n) => n.windowed) ? null : rainOn(date);
    const news = [...list.map(sentence), rain, big && `${big.title}, ${big.detail.charAt(0).toLowerCase()}${big.detail.slice(1)}`].filter(Boolean).join(" ") || `Nothing unusual ${name}.`;
    // Today's rain chance counts only what's left of the day, not rain that has already passed.
    const left = c.w.hourly.filter((h) => h.time.startsWith(date) && localStamp(h.time) >= x.nowS - 30);
    const pop = name === "today" && left.length ? Math.max(...left.map((h) => h.pop)) : d.pop;
    // The answer first, then the numbers.
    return `${news} ${name === "today" ? "Today" : "Tomorrow"}: ${temp(d.min)} to ${temp(d.max)}, ${pop}% chance of rain${name === "today" ? " from now" : ""}.`;
  };

  switch (q) {
    case "wear": {
      const low = Math.min(...hours.map((h) => h.feels));
      const high = Math.max(...hours.map((h) => h.feels));
      const what = low <= t.carryJacket ? "Wear a warm jacket" : high >= t.hotRide ? "Dress light and carry water" : high - low >= 8 ? "Bring a layer for the cooler trip" : "Everyday clothes will do";
      const wet = hours.some((h) => h.pop >= t.rainPossible) ? " Take something waterproof too." : "";
      const swing = swingLine(hoursOn(x.date), t, c.h12);
      return `${what}. It feels like ${temp(low)}${temp(low) === temp(high) ? "" : ` to ${temp(high)}`} ${commute ? "on your trips " : ""}${x.day}.${swing ? ` ${swing}` : ""}${wet}`;
    }
    case "umbrella": {
      const line = rainOn(x.date);
      if (hours.some((h) => h.pop >= t.rainPossible)) return `Yes, take one ${x.day}.${line ? ` ${line}` : ""}`;
      if (line) return commute ? `Not for your trips ${x.day}. ${line}` : `Maybe. ${line}`;
      // Dry trips don't mean a dry day: say so, or it contradicts the day's summary.
      const other = c.w.hourly.find((h) => {
        const hour = Number(h.time.slice(11, 13));
        return h.time.startsWith(x.date) && localStamp(h.time) >= x.nowS - 30 && hour >= 6 && hour <= 22 && h.pop >= t.rainLikely;
      });
      if (other) return `Not while you’re usually out ${x.day}, but rain is likely around ${at(other)}. Take one if you’re out then.`;
      return `No. It looks dry while you’re out ${x.day}.`;
    }
    case "home": {
      if (!x.back) return "I don’t have the forecast for your trip home yet.";
      const v = read(x.back, x.home);
      return `${v}: ${temp(x.back.temp)} at ${at(x.back)} ${x.back.time.startsWith(x.today) ? "today" : x.back.time.startsWith(x.tomorrow) ? "tomorrow" : x.day}.`;
    }
    case "leave": {
      const r = rec();
      // Only advice about timing changes the time. Anything else is added after the answer.
      if (r && /Leave \d+ minutes|leave after|go later|until they pass/i.test(r)) return r;
      const also = standsOut(x.date)[0];
      return `I’d keep your usual time.${also ? ` Also: ${sentence(also)}` : ""}`;
    }
    case "today":
      return daySummary(x.today, "today");
    case "tomorrow":
      return daySummary(x.tomorrow, "tomorrow");
    case "ahead": {
      const items = comingUpGrouped(c.w, c.country, c.units, c.h12, x.nowS, c.prefs.sensitive);
      return items.length ? items.map((i) => `${i.when}: ${i.title.toLowerCase()}. ${i.detail}`).join("\n") : "Nothing in the next few days that should change your plans.";
    }
    case "air": {
      const now = c.w.current.aqi;
      if (now === null) return "I don’t have an air reading here.";
      const level = now <= 50 ? "good" : now <= 100 ? "fair" : now <= 150 ? "poor for sensitive people" : "unhealthy";
      return `The air is ${level} right now (AQI ${Math.round(now)}).${now >= t.aqi ? " Keep hard effort outdoors short." : ""}`;
    }
    case "activity": {
      const s = suggest(c.w, c.activities, c.country, c.units, c.h12, x.nowS, c.prefs.sensitive);
      return s.length ? s.map((i) => `${i.headline} ${i.detail}`).join(" ") : "Add an activity in Settings and I’ll pick a time.";
    }
  }
}
