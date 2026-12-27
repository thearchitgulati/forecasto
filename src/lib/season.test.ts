import { describe, expect, it } from "vitest";
import { CITIES, cityFor, isOfficial, liveRisks, seasonRisks, type RiskKind, type SeasonRisk } from "./season";
import type { Hour, Weather } from "./types";
import { SEASON_RISKS } from "./season-data";

const entry = (over: Partial<SeasonRisk> = {}): SeasonRisk => ({
  city: "delhi", months: [12, 1], risk: "fog", text: "Fog", advice: "Go slow", sourceName: "IMD", url: "https://mausam.imd.gov.in/x", checked: "2026-12-27", ...over,
});
const delhi = CITIES.delhi;
const live = new Set<RiskKind>(["fog", "air", "flood", "other"]);
const hour = (over: Partial<Hour>): Hour => ({ time: "2026-12-28T08:00", temp: 15, feels: 15, pop: 0, precip: 0, code: 1, gust: 10, uv: 0, visibility: 10000, isDay: true, aqi: 50, ...over });
const forecast = (over: Partial<Hour>) => ({ utcOffsetSeconds: 19800, hourly: [hour(over)] }) as Weather;

describe("season risks", () => {
  it("matches a nearby town to its city, and nothing far away", () => {
    expect(cityFor({ lat: 28.46, lon: 77.03 })).toBe("delhi"); // Gurugram
    expect(cityFor({ lat: 26.91, lon: 75.79 })).toBeNull(); // Jaipur
  });
  it("shows only this month's risks, most dangerous first, two at most", () => {
    const list = [entry({ risk: "air" }), entry(), entry({ risk: "flood", months: [7] }), entry({ risk: "other" })];
    expect(seasonRisks(list, delhi, "2026-12-28", live).map((r) => r.risk)).toEqual(["fog", "air"]);
    expect(seasonRisks(list, delhi, "2026-07-10", live).map((r) => r.risk)).toEqual(["flood"]);
  });
  it("never shows a season's risk unless the forecast has it", () => {
    expect(seasonRisks([entry()], delhi, "2026-12-28", new Set())).toEqual([]);
  });
  it("reads live risks from the forecast", () => {
    const at = "2026-12-28T07:30";
    expect([...liveRisks(forecast({}), "IN", at)]).toEqual([]);
    expect(liveRisks(forecast({ visibility: 150 }), "IN", at).has("fog")).toBe(true);
    expect(liveRisks(forecast({ precip: 15 }), "IN", at).has("flood")).toBe(true);
    expect(liveRisks(forecast({ aqi: 200 }), "IN", at).has("air")).toBe(true);
    expect(liveRisks(forecast({ feels: 45 }), "IN", at).has("heat")).toBe(true);
  });
  it("hides entries that are stale or not from a government site", () => {
    expect(seasonRisks([entry({ checked: "2025-01-01" })], delhi, "2026-12-28", live)).toEqual([]);
    expect(seasonRisks([entry({ url: "https://news.example.com/fog" })], delhi, "2026-12-28", live)).toEqual([]);
    expect(isOfficial("https://gov.in.example.com/x")).toBe(false);
  });
  it("has Delhi's fog advice in late December, only when fog is forecast", () => {
    expect(seasonRisks(SEASON_RISKS, delhi, "2026-12-28", new Set(["fog"])).map((r) => r.risk)).toEqual(["fog"]);
    expect(seasonRisks(SEASON_RISKS, delhi, "2026-12-28", new Set())).toEqual([]);
  });
  it("has advice for every listed city", () => {
    expect(new Set(SEASON_RISKS.map((e) => e.city))).toEqual(new Set(Object.keys(CITIES)));
  });
  it("every published entry is complete and official", () => {
    for (const e of SEASON_RISKS) {
      expect(CITIES[e.city], e.city).toBeDefined();
      expect(isOfficial(e.url), e.url).toBe(true);
      expect(e.months.length && e.months.every((m) => m >= 1 && m <= 12)).toBeTruthy();
      expect(e.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(e.text.length).toBeLessThanOrEqual(90);
      expect(e.advice.length).toBeLessThanOrEqual(90);
    }
  });
});
