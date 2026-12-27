import { describe, expect, it } from "vitest";
import { iceRisk } from "./snow";
import { verdict } from "./verdict";
import { evaluate } from "./engine";
import type { Hour, Weather } from "./types";

const hour = (over: Partial<Hour>): Hour => ({ time: "2026-12-28T08:00", temp: 5, feels: 5, pop: 0, precip: 0, code: 1, gust: 5, uv: 0, visibility: 10000, isDay: true, aqi: null, ...over });
const lastNight = hour({ time: "2026-12-27T22:00", code: 61, precip: 1, pop: 90 });

describe("ice", () => {
  const frozen = hour({ temp: -3, feels: -7 });
  it("needs freezing and recent wet weather, including from yesterday", () => {
    expect(iceRisk(frozen, [lastNight, frozen])).toBe("icy");
    expect(iceRisk(frozen, [frozen])).toBeNull(); // cold but dry
    expect(iceRisk(hour({ temp: 2 }), [lastNight])).toBeNull();
    expect(iceRisk(frozen, [hour({ time: "2026-12-27T12:00", precip: 1 })])).toBeNull(); // over 12 hours ago
    expect(iceRisk(hour({ code: 66, temp: 0.5 }), [])).toBe("freezing-rain");
  });
  it("marks the trip", () => {
    expect(verdict(frozen, "CA", [lastNight, frozen]).text).toBe("May be icy");
    expect(verdict(hour({ code: 73, pop: 90, temp: -2 }), "CA").text).toBe("May be icy");
    expect(verdict(hour({ code: 73, pop: 90, temp: 1 }), "CA").text).toBe("Snow");
  });
});

const weather = (hours: Hour[]): Weather => ({
  timezone: "America/Toronto", utcOffsetSeconds: 0,
  current: { time: "2026-12-28T05:00", temp: 0, feels: 0, humidity: 80, code: 1, wind: 5, gust: 5, isDay: false, aqi: null, uv: null },
  hourly: hours, daily: [], aqiAvailable: false, fetchedAt: 0,
});
const advice = (hours: Hour[]) =>
  evaluate(weather(hours), { modes: ["walk"], days: [0, 1, 2, 3, 4, 5, 6] }, "CA", { temp: "c", wind: "kmh" }, false, Date.parse("2026-12-28T05:00Z"))!.recommendations;

describe("advice", () => {
  it("talks about snow, never rain, on a snowy morning", () => {
    const ids = advice([hour({ code: 73, pop: 90, precip: 1, temp: 1 })]).map((r) => r.id);
    expect(ids).toContain("S1");
    expect(ids).not.toContain("R1");
  });
  it("leads with ice after a wet, freezing night", () => {
    const top = advice([lastNight, hour({ temp: -3, feels: -7 })])[0];
    expect(top.id).toBe("I1");
    expect(top.detail).toContain("may be icy");
    expect(advice([hour({ code: 73, pop: 90, precip: 1, temp: -3 })]).map((r) => r.id)).not.toContain("S1");
  });
});
