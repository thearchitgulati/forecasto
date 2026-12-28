import { describe, expect, it } from "vitest";
import { suggest } from "./activities";
import { localStamp } from "./format";
import type { Hour, Weather } from "./types";

const units = { temp: "c" as const, wind: "kmh" as const };
const day = (date: string, over: (h: number) => Partial<Hour> = () => ({})): Hour[] =>
  Array.from({ length: 24 }, (_, i) => ({
    time: `${date}T${String(i).padStart(2, "0")}:00`, temp: 16, feels: 16, pop: 0, precip: 0, code: 1, gust: 10, uv: 0, visibility: 10000, isDay: i >= 7 && i < 18, aqi: 40, ...over(i),
  }));
const weather = (hourly: Hour[]) => ({ hourly } as Weather);
const at = (t: string) => localStamp(t);
const run = (hours: Hour[], prefs = { run: ["evening" as const] }, now = "2026-12-28T09:00") => suggest(weather(hours), prefs, "IN", units, true, at(now));

const next = day("2026-12-29");

describe("best time", () => {
  it("picks the driest hour with daylight inside the usual times", () => {
    const [s] = run([...day("2026-12-28", (h) => ({ pop: h === 19 ? 0 : 45 })), ...next]);
    expect(s.headline).toBe("Run around 7 PM.");
    expect(s.detail).toBe("Dry, feels 16°, good air. It will be dark.");
  });
  it("says so when nothing suits, and points to tomorrow", () => {
    const [s] = run([...day("2026-12-28", () => ({ pop: 90 })), ...next]);
    expect(s.headline).toBe("Not a good day for a run.");
    expect(s.detail).toMatch(/^Rain in your usual times\. Tomorrow 5 PM looks better\./);
  });
  it("moves to tomorrow once today's times have passed", () => {
    const [s] = run([...day("2026-12-28"), ...next], { run: ["morning" as const] } as never, "2026-12-28T12:00");
    expect(s.headline).toMatch(/^Tomorrow, run around 7 AM\./);
  });
  it("warns a dog walker about ice instead of ruling the hour out", () => {
    const frozen = day("2026-12-28", (h) => ({ temp: -3, feels: -6, precip: h === 12 ? 1 : 0 }));
    const res = suggest(weather(frozen), { run: ["evening"], dog: ["evening"] }, "CA", units, true, at("2026-12-28T09:00"));
    expect(res[0].headline).toBe("Not a good day for a run.");
    expect(res[1].detail).toContain("Paths may be icy.");
  });
  it("gives cycling a gust limit and unhealthy air a caution", () => {
    expect(run(day("2026-12-28", () => ({ gust: 55 })), { cycle: ["evening"] } as never)[0].detail).toMatch(/^Strong gusts/);
    expect(run(day("2026-12-28", () => ({ aqi: 170 })))[0].detail).toContain("The air is unhealthy");
  });
  it("is silent with nothing added or outside the supported countries", () => {
    expect(run(day("2026-12-28"), {} as never)).toEqual([]);
    expect(suggest(weather(day("2026-12-28")), { run: ["evening"] }, "FR", units, true, at("2026-12-28T09:00"))).toEqual([]);
  });
  it("waits for daylight rather than sending someone out in the dark", () => {
    const winter = (date: string) => day(date, (h) => ({ isDay: h >= 8, feels: h < 8 ? 17 : 4 }));
    const [s] = run([...winter("2026-12-28"), ...winter("2026-12-29")], { run: ["morning"] } as never, "2026-12-28T04:00");
    expect(s.headline).toBe("Run around 8 AM.");
  });
  it("picks the lightest end of a dark morning", () => {
    const dark = (date: string) => day(date, () => ({ isDay: false }));
    const [s] = run([...dark("2026-12-28"), ...dark("2026-12-29")], { run: ["morning"] } as never, "2026-12-28T04:00");
    expect(s.headline).toBe("Run around 8 AM.");
  });
});
