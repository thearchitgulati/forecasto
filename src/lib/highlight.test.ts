import { describe, expect, it } from "vitest";
import { highlight } from "./highlight";
import type { Hour, Weather } from "./types";

const weather = (over: (h: number) => Partial<Hour> = () => ({})): Weather => ({
  timezone: "Europe/London", utcOffsetSeconds: 0, aqiAvailable: true, fetchedAt: 0,
  hourly: Array.from({ length: 48 }, (_, i) => ({
    time: `2026-12-${i < 24 ? 28 : 29}T${String(i % 24).padStart(2, "0")}:00`, temp: 10, feels: 9, pop: 0, precip: 0, code: 1, gust: 10, uv: 1, visibility: 20000, isDay: true, aqi: 30, ...over(i),
  })),
  current: { time: "2026-12-28T08:00", temp: 10, feels: 9, humidity: 60, code: 1, wind: 5, gust: 10, isDay: true, aqi: 30, uv: 1 },
  daily: [],
});
const run = (w: Weather) => highlight(w, "GB", { temp: "c", wind: "mph" }, true, [], Date.parse("2026-12-28T08:00Z"));

describe("highlight", () => {
  it("says nothing on a calm day", () => {
    expect(run(weather())).toBeNull();
  });
  it("says when rain starts, and when it stops", () => {
    expect(run(weather((h) => (h >= 15 && h < 17 ? { pop: 80 } : {})))?.title).toBe("Rain likely from 3 PM");
    expect(run(weather((h) => (h >= 8 && h < 11 ? { pop: 80 } : {})))?.title).toBe("Rain likely until 11 AM");
  });
  it("puts the more important thing first", () => {
    const w = weather((h) => (h === 10 ? { gust: 90 } : h === 18 ? { code: 95, pop: 60 } : {}));
    expect(run(w)?.kind).toBe("storm");
  });
  it("looks only 12 hours ahead", () => {
    expect(run(weather((h) => (h >= 30 ? { pop: 90 } : {})))).toBeNull();
  });
  it("uses the same words for rain as the trips do", () => {
    expect(run(weather((h) => (h === 18 ? { pop: 66 } : {})))?.title).toBe("Rain possible from 6 PM");
    expect(run(weather((h) => (h === 18 ? { pop: 75 } : {})))?.title).toBe("Rain likely from 6 PM");
  });
});
