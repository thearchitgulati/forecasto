import { describe, expect, it } from "vitest";
import { answer, questionsFor, type AskContext } from "./ask";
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
    expect(answer("umbrella", ctx(calm))).toBe("No. The chance of rain on your trips today is 0% at most.");
    expect(answer("umbrella", ctx(wetHome))).toBe("Yes. There’s a 60% chance around 6 PM today.");
    expect(answer("home", ctx(wetHome))).toContain("Rain likely");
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
});
