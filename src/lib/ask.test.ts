import { describe, expect, it } from "vitest";
import { answer, dayAfter, labelFor, questionsFor, type AskContext } from "./ask";
import { DEFAULT_PREFS } from "./engine";
import type { Hour, Weather } from "./types";

const day = (date: string, over: (h: number) => Partial<Hour> = () => ({})): Hour[] =>
  Array.from({ length: 24 }, (_, i) => ({
    time: `${date}T${String(i).padStart(2, "0")}:00`, temp: 20, feels: 20, pop: 0, precip: 0, code: 1, gust: 10, uv: 2, visibility: 10000, isDay: true, aqi: 40, ...over(i),
  }));
const weather = (hourly: Hour[]): Weather => ({
  timezone: "Asia/Kolkata", utcOffsetSeconds: 0, hourly, aqiAvailable: true, fetchedAt: 0,
  current: { time: "2026-12-28T06:00", temp: 20, feels: 20, humidity: 50, code: 1, wind: 5, gust: 10, isDay: true, aqi: 40, uv: 0 },
  daily: ["2026-12-28", "2026-12-29"].map((date) => ({ date, code: 1, max: 27, min: 18, pop: 10, sunrise: `${date}T07:00`, sunset: `${date}T18:00`, uvMax: 5 })),
});
const ctx = (hourly: Hour[], over: Partial<AskContext> = {}): AskContext => ({
  w: weather(hourly), work: null, prefs: DEFAULT_PREFS, activities: {}, country: "IN", units: { temp: "c", wind: "kmh" }, h12: true, now: Date.parse("2026-12-28T06:00Z"), ...over,
});
const calm = [...day("2026-12-28"), ...day("2026-12-29")];
const wetHome = [...day("2026-12-28", (h) => (h === 18 ? { pop: 60, code: 61 } : {})), ...day("2026-12-29")];

describe("assistant", () => {
  it("answers from the forecast for the trips still ahead", () => {
    expect(answer("umbrella", ctx(calm))).toBe("No. It looks dry while you’re out today.");
    expect(answer("umbrella", ctx(wetHome))).toBe("Yes, take one today. Dry until 6 PM, then rain possible.");
    expect(answer("home", ctx(wetHome))).toContain("Rain possible"); // 60% is under "likely"
    expect(answer("umbrella", ctx(calm, { now: Date.parse("2026-12-28T22:00Z") }))).toContain("tomorrow");
  });
  it("respects what bothers the person", () => {
    const drizzly = [...day("2026-12-28", (h) => (h === 8 ? { pop: 35 } : {})), ...day("2026-12-29")];
    expect(answer("umbrella", ctx(drizzly))).toMatch(/^No/);
    expect(answer("umbrella", ctx(drizzly, { prefs: { ...DEFAULT_PREFS, sensitive: ["rain"] } }))).toMatch(/^Yes/);
  });
  it("offers only questions it can answer", () => {
    expect(questionsFor(ctx(calm))).not.toContain("activity");
    expect(questionsFor(ctx(calm))[0]).toBe("leave");
    expect(answer("ahead", ctx(calm))).toBe("Nothing in the next few days that should change your plans.");
    expect(answer("wear", ctx(calm, { country: "FR" }))).toContain("so far");
  });
  it("keeps follow-ups on the day being talked about", () => {
    const wetTomorrow = [...day("2026-12-28"), ...day("2026-12-29", () => ({ pop: 100, precip: 2, code: 63 }))];
    const c = ctx(wetTomorrow);
    const on = dayAfter("tomorrow", "today");
    expect(on).toBe("tomorrow");
    expect(dayAfter("umbrella", on)).toBe("tomorrow");
    expect(dayAfter("air", on)).toBe("tomorrow");
    expect(labelFor("umbrella", on)).toBe("Do I need an umbrella tomorrow?");
    expect(answer("umbrella", c, on)).toBe("Yes, take one tomorrow. Rain likely from 8 AM to 7 PM.");
    expect(answer("wear", c, on)).toContain("tomorrow");
    expect(answer("home", c, on)).toContain("6 PM tomorrow");
    expect(answer("leave", c, on)).not.toContain("today");
    expect(answer("umbrella", c, "today")).toContain("today");
  });
  it("offers a way back to today and drops what was answered", () => {
    const next = questionsFor(ctx(calm), "tomorrow", ["Do I need an umbrella tomorrow?"]);
    expect(next).toContain("today");
    expect(next).not.toContain("tomorrow");
    expect(next).not.toContain("umbrella");
    expect(questionsFor(ctx(calm, { now: Date.parse("2026-12-28T22:00Z") }), "tomorrow")).not.toContain("today");
    expect(questionsFor(ctx(calm, { now: Date.parse("2026-12-28T22:00Z") }))[0]).toBe("tomorrow");
  });
  it("does not call a day dry when only the trips are", () => {
    const noonRain = [...day("2026-12-28", (h) => (h === 13 ? { pop: 80 } : {})), ...day("2026-12-29")];
    expect(answer("umbrella", ctx(noonRain))).toBe("Not for your trips today. Dry until 1 PM, rain likely to 2 PM.");
  });
  it("answers the timing question, not just the day's top advice", () => {
    const cold = [...day("2026-12-28", () => ({ temp: 4, feels: 3 })), ...day("2026-12-29", () => ({ temp: 4, feels: 3 }))];
    expect(answer("leave", ctx(cold, { country: "GB" }))).toMatch(/^I’d keep your usual time\./);
  });
  it("leaves rain that has passed out of the rest of today", () => {
    const earlier = [...day("2026-12-28", (h) => (h === 2 ? { pop: 98 } : {})), ...day("2026-12-29")];
    expect(answer("today", ctx(earlier))).toContain("0% chance of rain from now");
  });
});

describe("assistant on a night shift", () => {
  const prefs = { ...DEFAULT_PREFS, modes: ["bike" as const], leave: "21:30", ret: "06:30" };
  const wetThisMorning = [...day("2026-12-28", (h) => (h === 6 ? { pop: 90, code: 63 } : {})), ...day("2026-12-29")];
  it("answers about this morning's ride home in the small hours", () => {
    expect(answer("umbrella", ctx(wetThisMorning, { prefs, now: Date.parse("2026-12-28T01:30Z") }))).toBe("Yes, take one today. Dry until 6 AM, then rain likely.");
  });
  it("then pairs tonight with tomorrow morning", () => {
    const wetNext = [...day("2026-12-28"), ...day("2026-12-29", (h) => (h === 6 ? { pop: 80, code: 63 } : {}))];
    expect(answer("home", ctx(wetNext, { prefs, now: Date.parse("2026-12-28T15:00Z") }))).toContain("at 6 AM tomorrow");
  });
});
