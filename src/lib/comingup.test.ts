import { describe, expect, it } from "vitest";
import { comingUp, comingUpGrouped } from "./comingup";
import { localStamp } from "./format";
import type { Hour, Weather } from "./types";

const day = (date: string, over: (h: number) => Partial<Hour> = () => ({})): Hour[] =>
  Array.from({ length: 24 }, (_, i) => ({
    time: `${date}T${String(i).padStart(2, "0")}:00`, temp: 7, feels: 5, pop: 0, precip: 0, code: 3, gust: 15, uv: 0, visibility: 10000, isDay: true, aqi: 60, ...over(i),
  }));
const run = (hourly: Hour[]) => comingUp({ hourly } as Weather, "US", { temp: "c", wind: "kmh" }, true, localStamp("2026-12-27T10:00"));

describe("coming up", () => {
  it("is empty on an uneventful spell, including light drizzle", () => {
    expect(run([...day("2026-12-27", () => ({ code: 51, pop: 19, precip: 0.1 })), ...day("2026-12-28")])).toEqual([]);
  });
  it("leads with tomorrow's storm even when today is calm", () => {
    const [c] = run([...day("2026-12-27"), ...day("2026-12-28", (h) => (h >= 2 && h < 16 ? { code: 63, pop: 100, precip: 4, gust: h === 15 ? 87 : 70 } : {}))]);
    expect(c).toMatchObject({ when: "Tomorrow", title: "Heavy rain and strong winds", detail: "From 2 AM. Gusts up to 87 km/h." });
  });
  it("ignores a passing flurry", () => {
    expect(run(day("2026-12-30", (h) => (h === 4 ? { code: 85, precip: 0.1, temp: 4 } : {})))).toEqual([]);
  });
  it("looks further ahead for the big things only", () => {
    const res = run([...day("2026-12-27"), ...day("2026-12-30", () => ({ code: 73, temp: -1, precip: 1, pop: 90 })), ...day("2026-12-31", () => ({ code: 45 }))]);
    expect(res.map((c) => [c.when, c.title])).toEqual([["Wednesday", "Snow and ice"]]);
  });
  it("says the same news once across days in a row, with the worst figure", () => {
    const smog = [...day("2026-12-27", () => ({ aqi: 160 })), ...day("2026-12-28", () => ({ aqi: 190 })), ...day("2026-12-29", () => ({ aqi: 170 }))];
    const list = comingUpGrouped({ hourly: smog } as Weather, "US", { temp: "c", wind: "kmh" }, true, localStamp("2026-12-27T10:00"));
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ when: "Today to Tuesday", title: "Unhealthy air", detail: "Under way now. AQI up to 190." });
    expect(run(smog)).toHaveLength(3);
  });
});
