import { describe, expect, it } from "vitest";
import { nextDate, occursOn, planHeadline, readPlan, type Plan } from "./plans";
import { localStamp } from "./format";
import type { Hour, Weather } from "./types";

const day = (date: string, over: (h: number) => Partial<Hour> = () => ({})): Hour[] =>
  Array.from({ length: 24 }, (_, i) => ({
    time: `${date}T${String(i).padStart(2, "0")}:00`, temp: 14, feels: 14, pop: 0, precip: 0, code: 1, gust: 10, uv: 1, visibility: 20000, isDay: i >= 7 && i < 19, aqi: 30, ...over(i),
  }));
const weather = (hourly: Hour[]) => ({ hourly, utcOffsetSeconds: 0, aqiAvailable: true }) as unknown as Weather;
const c = { country: "GB", units: { temp: "c" as const, wind: "mph" as const }, h12: true };
// 2026-12-29 is a Tuesday.
const DATE = "2026-12-29";
const plan = (over: Partial<Plan> = {}): Plan => ({ id: "a", kind: "other", name: "Picnic", days: [2], from: "11:00", to: "15:00", ...over });
const read = (p: Plan, over: (h: number) => Partial<Hour> = () => ({})) => readPlan(weather(day(DATE, over)), p, DATE, c)!;

describe("when a plan is on", () => {
  it("follows its weekdays, or its one date", () => {
    expect(occursOn(plan(), DATE)).toBe(true);
    expect(occursOn(plan({ days: [], date: "2027-01-02" }), DATE)).toBe(false);
  });
  it("moves to next week once today's is over, and drops a passed one-off", () => {
    expect(nextDate(plan(), localStamp(`${DATE}T12:00`))).toBe(DATE);
    expect(nextDate(plan(), localStamp(`${DATE}T18:00`))).toBe("2027-01-05");
    expect(nextDate(plan({ days: [], date: "2026-12-28" }), localStamp(`${DATE}T09:00`))).toBeNull();
  });
});

describe("judging a plan", () => {
  it("says fine, or when the rain is", () => {
    expect(read(plan())).toMatchObject({ bad: false, text: "Looks fine." });
    expect(read(plan(), (h) => (h >= 13 && h < 14 ? { pop: 80 } : {}))).toMatchObject({ bad: true, kind: "rain", text: "Dry until 1 PM, rain likely to 2 PM." });
  });
  it("judges a school run only at drop-off and pick-up", () => {
    const run = plan({ kind: "school", name: "School run", from: "08:00", to: "15:00" });
    expect(read(run, (h) => (h === 11 ? { pop: 90 } : {})).bad).toBe(false);
    expect(read(run, (h) => (h === 15 ? { pop: 90 } : {})).text).toBe("Rain likely at 3 PM.");
  });
  it("finds a dry spell for washing, or says there isn't one", () => {
    const wash = plan({ kind: "washing", name: "Washing", from: "08:00", to: "18:00" });
    expect(read(wash, (h) => (h >= 14 ? { pop: 80 } : {})).text).toBe("Good drying: dry from 8 AM to 2 PM.");
    const wet = read(wash, (h) => (h % 3 === 0 ? { pop: 80 } : {}));
    expect(wet.bad).toBe(true);
    expect(planHeadline(wet, "today").headline).toBe("No drying today.");
  });
  it("puts danger before rain", () => {
    expect(read(plan(), (h) => (h === 12 ? { pop: 90, code: 95 } : {}))).toMatchObject({ kind: "storm" });
  });
  it("says nothing about a day the forecast doesn't reach", () => {
    expect(readPlan(weather(day(DATE)), plan(), "2027-01-20", c)).toBeNull();
  });
});
