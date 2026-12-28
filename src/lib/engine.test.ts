import { describe, expect, it } from "vitest";
import { evaluate } from "./engine";
import type { Hour, Prefs, Units, Weather } from "./types";

const METRIC: Units = { temp: "c", wind: "kmh" };
const UK: Units = { temp: "c", wind: "mph" };

// Monday 21 Dec 2026 is a commute day. Times are UTC (offset 0) for simplicity.
const DAY = "2026-12-21";
const NEXT = "2026-12-22";

function hours(over: (time: string) => Partial<Hour> = () => ({})): Hour[] {
  const out: Hour[] = [];
  for (const d of [DAY, NEXT]) {
    for (let h = 0; h < 24; h++) {
      const time = `${d}T${String(h).padStart(2, "0")}:00`;
      out.push({ time, temp: 15, feels: 15, pop: 0, precip: 0, code: 1, gust: 10, uv: 1, visibility: 10000, isDay: h > 7 && h < 17, aqi: 30, ...over(time) });
    }
  }
  return out;
}

function weather(over?: (time: string) => Partial<Hour>): Weather {
  const hourly = hours(over);
  return {
    timezone: "UTC",
    utcOffsetSeconds: 0,
    current: { time: `${DAY}T06:00`, temp: 15, feels: 15, humidity: 60, code: 1, wind: 5, gust: 10, isDay: false, aqi: 30, uv: 0 },
    hourly,
    daily: [],
    aqiAvailable: true,
    fetchedAt: 0,
  };
}

const at = (hm: string, d = DAY) => Date.parse(`${d}T${hm}:00Z`);
const hourOf = (t: string) => Number(t.slice(11, 13));
const bike: Partial<Prefs> = { modes: ["bike"], leave: "08:00", ret: "18:00" };
const ids = (r: ReturnType<typeof evaluate>) => r!.recommendations.map((x) => x.id);

describe("rules engine", () => {
  it("returns null outside the launch countries", () => {
    expect(evaluate(weather(), bike, "FR", METRIC, false, at("06:00"))).toBeNull();
  });

  it("gives the all-clear when nothing matches", () => {
    const r = evaluate(weather(), bike, "GB", UK, true, at("06:00"))!;
    expect(r.recommendations).toEqual([]);
    expect(r.target).toBe("today");
  });

  it("matches the PRD's Maya example: W2 then R3", () => {
    const w = weather((t) => (t.startsWith(DAY) && hourOf(t) === 18 ? { pop: 55 } : t.startsWith(DAY) && hourOf(t) === 17 ? { gust: 45 } : {}));
    const r = evaluate(w, bike, "GB", UK, true, at("06:00"))!;
    expect(ids(r)).toEqual(["W2", "R3"]);
    expect(r.recommendations[0].detail).toContain("28 mph");
    expect(r.recommendations[1].detail).toContain("55% chance of rain around 6 PM");
  });

  it("R1 for bikers, R2 for drivers when morning rain is likely", () => {
    const w = weather((t) => (t.startsWith(DAY) && hourOf(t) === 8 ? { pop: 80, precip: 2 } : {}));
    expect(ids(evaluate(w, bike, "US", METRIC, true, at("06:00")))).toContain("R1");
    const car = ids(evaluate(w, { ...bike, modes: ["car"] }, "US", METRIC, true, at("06:00")));
    expect(car).toContain("R2");
    expect(car).not.toContain("R1");
    expect(car).not.toContain("R4"); // superseded by R2
  });

  it("R1 suggests the car to someone who bikes and drives but never takes transit", () => {
    const w = weather((t) => (t.startsWith(DAY) && hourOf(t) === 8 ? { pop: 80 } : {}));
    const r = evaluate(w, { ...bike, modes: ["bike", "car"] }, "US", METRIC, true, at("06:00"))!;
    expect(r.recommendations.find((x) => x.id === "R1")!.headline).toBe("Rainy ride today.");
  });

  it("R4 when rain starts within 30 minutes of leaving", () => {
    const w = weather((t) => (t.startsWith(DAY) && hourOf(t) === 8 ? { pop: 60, precip: 1 } : {}));
    expect(ids(evaluate(w, { ...bike, modes: ["car"], leave: "07:45" }, "US", METRIC, true, at("06:00")))).toContain("R4");
  });

  it("C1 is bike-only and supersedes C3", () => {
    const w = weather(() => ({ feels: -15, temp: -10 }));
    expect(ids(evaluate(w, bike, "CA", METRIC, true, at("06:00")))).toEqual(["C1"]);
    expect(ids(evaluate(w, { ...bike, modes: ["car"] }, "CA", METRIC, true, at("06:00")))).toEqual(["C3"]);
  });

  it("uses regional thresholds: 10°C is cold for India, not for Canada", () => {
    const w = weather(() => ({ feels: 10, temp: 10 }));
    expect(ids(evaluate(w, bike, "IN", METRIC, true, at("06:00")))).toContain("C1");
    expect(ids(evaluate(w, bike, "CA", METRIC, true, at("06:00")))).toEqual([]);
  });

  it("C2 when the trip home is 8°C colder", () => {
    const w = weather((t) => (hourOf(t) >= 16 ? { temp: 4, feels: 4 } : { temp: 14, feels: 14 }));
    const r = evaluate(w, { ...bike, modes: ["car"] }, "GB", UK, true, at("06:00"))!;
    expect(ids(r)).toContain("C2");
    expect(r.recommendations.find((x) => x.id === "C2")!.detail).toBe("14° when you leave but 4° when you head home. Carry a jacket.");
  });

  it("H1 is a safety warning and ranks first", () => {
    const w = weather((t) => (hourOf(t) === 8 ? { feels: 47, temp: 42, gust: 45 } : hourOf(t) === 9 ? { feels: 43, temp: 40 } : {}));
    const r = evaluate(w, bike, "IN", METRIC, true, at("06:00"))!;
    expect(r.recommendations[0].id).toBe("H1");
    expect(ids(r)).not.toContain("H2");
  });

  it("W1 for gusts of 60 km/h after 10 PM", () => {
    const w = weather((t) => (t === `${DAY}T23:00` ? { gust: 70 } : {}));
    const r = evaluate(w, { modes: ["car"] }, "AU", METRIC, true, at("06:00"))!;
    expect(r.recommendations[0].id).toBe("W1");
  });

  it("A2 needs air quality data and applies to bike and walk only", () => {
    const w = weather(() => ({ aqi: 180 }));
    expect(ids(evaluate(w, { ...bike, modes: ["walk"] }, "IN", METRIC, true, at("06:00")))).toContain("A2");
    expect(ids(evaluate(w, { ...bike, modes: ["car"] }, "IN", METRIC, true, at("06:00")))).not.toContain("A2");
    expect(ids(evaluate({ ...w, aqiAvailable: false }, { ...bike, modes: ["walk"] }, "IN", METRIC, true, at("06:00")))).not.toContain("A2");
  });

  it("skips morning advice once the morning window has passed", () => {
    const w = weather((t) => (t.startsWith(DAY) && hourOf(t) === 8 ? { pop: 90 } : {}));
    expect(ids(evaluate(w, bike, "US", METRIC, true, at("12:00")))).toEqual([]);
  });

  it("looks ahead to tomorrow after the trip home", () => {
    const w = weather((t) => (t.startsWith(NEXT) && hourOf(t) === 8 ? { pop: 85 } : {}));
    const r = evaluate(w, bike, "US", METRIC, true, at("20:30"))!;
    expect(r.target).toBe("tomorrow");
    expect(r.recommendations[0].headline).toBe("Rainy ride tomorrow.");
  });

  it("checks the whole daytime on non-commute days", () => {
    const sat = "2026-12-26";
    const w = weather();
    w.hourly = w.hourly.map((h) => ({ ...h, time: h.time.replace(DAY, sat).replace(NEXT, "2026-12-27") }));
    w.hourly = w.hourly.map((h) => (h.time === `${sat}T15:00` ? { ...h, gust: 50 } : h));
    const r = evaluate(w, bike, "GB", UK, true, at("09:00", sat))!;
    expect(r.commuteDay).toBe(false);
    expect(r.recommendations[0].detail).toBe("Strong gusts today (31 mph). Allow extra time.");
  });

  it("shows at most 3 recommendations, ordered by priority", () => {
    const w = weather((t) => (hourOf(t) === 8 ? { pop: 90, precip: 3, feels: -15, temp: -10, gust: 50, aqi: 200 } : {}));
    const r = evaluate(w, { ...bike, modes: ["bike", "walk"] }, "US", METRIC, true, at("06:00"))!;
    expect(r.recommendations.length).toBe(3);
    const p = r.recommendations.map((x) => x.priority);
    expect([...p].sort()).toEqual(p);
  });
});

import { ago } from "./format";
describe("fog", () => {
  const foggyAt8 = weather((t) => (t.endsWith("T08:00") ? { visibility: 120, code: 45 } : {}));
  const run = (w: Weather) => evaluate(w, bike, "IN", METRIC, true, at("06:00"));

  it("leads the advice when a trip is foggy", () => {
    const res = run(foggyAt8);
    expect(res?.recommendations[0]?.id).toBe("F1");
    expect(res?.recommendations[0]?.detail).toContain("100 m");
  });
  it("suggests going later only when the fog is due to clear soon", () => {
    expect(run(foggyAt8)?.recommendations[0].detail).toMatch(/clear by 9/);
    const allDay = weather(() => ({ visibility: 120, code: 45 }));
    expect(run(allDay)?.recommendations[0].detail).not.toContain("go later");
  });
  it("says nothing on a clear day", () => {
    expect(run(weather())?.recommendations.some((r) => r.id === "F1")).toBeFalsy();
  });
});

describe("ago", () => {
  it("reads naturally from seconds to days", () => {
    expect(ago(3_000)).toBe("just now");
    expect(ago(32_000)).toBe("a few seconds ago");
    expect(ago(70_000)).toBe("a minute ago");
    expect(ago(3 * 60_000)).toBe("a few minutes ago");
    expect(ago(14 * 60_000)).toBe("14 minutes ago");
    expect(ago(65 * 60_000)).toBe("an hour ago");
    expect(ago(2 * 3_600_000 + 5 * 60_000)).toBe("2 hours ago");
    expect(ago(30 * 3_600_000)).toBe("yesterday");
    expect(ago(3 * 86_400_000)).toBe("3 days ago");
    expect(ago(-5_000)).toBe("just now");
  });
  it("warns about a cold way home once the morning has passed", () => {
    const chilly = () => ({ temp: 5, feels: 3 });
    const r = evaluate(weather(chilly), { modes: ["car"], leave: "08:00", ret: "18:00" }, "GB", METRIC, false, at("14:00"));
    expect(ids(r)).toContain("C3");
    expect(r!.recommendations.find((x) => x.id === "C3")!.detail).toMatch(/^Cold on the way home/);
  });

  describe("night shifts", () => {
    const night: Partial<Prefs> = { modes: ["bike"], leave: "21:30", ret: "06:30" };
    const warmEvenings = weather((t) => (hourOf(t) >= 18 ? { temp: 28, feels: 28 } : { temp: 18, feels: 18 }));

    it("treats the small hours as last night's shift: only the trip home is left", () => {
      const r = evaluate(warmEvenings, night, "AU", METRIC, false, at("01:30", NEXT))!;
      expect(r).toMatchObject({ target: "today", targetDate: NEXT, tripDate: DAY });
      expect(ids(r)).not.toContain("C2"); // was: "28° when you leave but 18° when you head home"
    });
    it("pairs tonight with tomorrow morning", () => {
      const r = evaluate(warmEvenings, night, "AU", METRIC, false, at("15:00"))!;
      expect(r.tripDate).toBe(DAY);
      expect(r.recommendations.find((x) => x.id === "C2")?.detail).toContain("28° when you leave but 18°");
    });
  });

  it("only suggests transport the person uses", () => {
    const wet = weather(() => ({ pop: 90, precip: 2, code: 63, feels: -5, temp: 3, gust: 45, aqi: 180 }));
    for (const modes of [["walk"], ["bike"], ["bike", "walk"]] as Prefs["modes"][]) {
      const r = evaluate(wet, { modes, leave: "08:00", ret: "18:00" }, "GB", UK, true, at("06:00"))!;
      const text = r.recommendations.map((x) => `${x.headline} ${x.detail}`).join(" ");
      expect(text).not.toMatch(/metro|the bus|the car/i);
    }
  });

  it("advises a cold, smoggy ride as one message and leaves the choice to the rider", () => {
    const w = weather(() => ({ feels: 7, temp: 9, aqi: 160 }));
    const r = evaluate(w, { modes: ["bike", "transit"], leave: "08:00", ret: "18:00" }, "IN", METRIC, true, at("06:00"))!;
    expect(ids(r)).toEqual(["C1"]);
    expect(r.recommendations[0]).toMatchObject({ headline: "Cold, smoggy ride today." });
    expect(r.recommendations[0].detail).toContain("(AQI 160). If you ride: gloves, warm layers and a mask. The metro or bus avoids both.");
  });
});
