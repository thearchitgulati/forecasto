import { describe, expect, it } from "vitest";
import { fmtVisibility, fogLevel } from "./fog";
import { verdict } from "./verdict";
import type { Hour, Units } from "./types";

const metric: Units = { temp: "c", wind: "kmh" };
const hour = (over: Partial<Hour>): Hour => ({ time: "2026-12-27T08:00", temp: 12, feels: 12, pop: 0, precip: 0, code: 1, gust: 5, uv: 0, visibility: 10000, isDay: true, aqi: 90, ...over });

describe("fog", () => {
  it("bands visibility", () => {
    expect(fogLevel(hour({ visibility: 120 }))).toBe("dense");
    expect(fogLevel(hour({ visibility: 600 }))).toBe("fog");
    expect(fogLevel(hour({ visibility: 1500, code: 45 }))).toBe("fog");
    expect(fogLevel(hour({ visibility: 1500 }))).toBeNull();
  });
  it("is never called fine on a trip, and dense fog outranks rain", () => {
    expect(verdict(hour({ visibility: 260 }), "IN").text).toBe("Foggy");
    expect(verdict(hour({ visibility: 120, pop: 80 }), "IN").text).toBe("Dense fog");
    expect(verdict(hour({ visibility: 600, pop: 80 }), "IN").text).toBe("Rain likely");
    expect(verdict(hour({ visibility: 600 }), "FR").text).toBe("Foggy");
  });
  it("shows rounded distances in the user's units", () => {
    expect(fmtVisibility(120, metric)).toBe("100 m");
    expect(fmtVisibility(260, metric)).toBe("250 m");
    expect(fmtVisibility(120, { temp: "f", wind: "mph" })).toBe("400 ft");
  });
});

describe("missing visibility", () => {
  it("is not read as clear or as fog", () => {
    expect(fogLevel(hour({ visibility: null }))).toBeNull();
    expect(fogLevel(hour({ visibility: null, code: 45 }))).toBe("fog");
  });
});
