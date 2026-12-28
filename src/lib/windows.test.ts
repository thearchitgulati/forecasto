import { describe, expect, it } from "vitest";
import { rainLine, swingLine } from "./windows";
import { changeNote, remember, type Seen } from "./changes";
import { thresholdsFor } from "./regions";
import type { Hour } from "./types";

const t = thresholdsFor("GB")!;
const hours = (over: (h: number) => Partial<Hour> = () => ({})): Hour[] =>
  Array.from({ length: 11 }, (_, i) => ({
    time: `2026-12-29T${String(i + 8).padStart(2, "0")}:00`, temp: 10, feels: 10, pop: 0, precip: 0, code: 1, gust: 10, uv: 1, visibility: 20000, isDay: true, aqi: 30, ...over(i + 8),
  }));
const wet = (...list: number[]) => hours((h) => (list.includes(h) ? { pop: 80 } : {}));

describe("rain windows", () => {
  it("says nothing on a dry outing", () => expect(rainLine(hours(), t, true)).toBeNull());
  it("says when it starts and stops", () => {
    expect(rainLine(wet(16, 17), t, true)).toBe("Dry until 4 PM, rain likely to 6 PM.");
    expect(rainLine(wet(8, 9), t, true)).toBe("Rain likely until 10 AM, then dry.");
    expect(rainLine(wet(17, 18), t, true)).toBe("Dry until 5 PM, then rain likely.");
    expect(rainLine(wet(9, 14), t, true)).toBe("Rain likely from 9 AM to 10 AM, and again from 2 PM.");
  });
  it("calls a lower chance possible", () => expect(rainLine(hours((h) => (h === 12 ? { pop: 45 } : {})), t, true)).toBe("Dry until 12 PM, rain possible to 1 PM."));
});

describe("start to finish", () => {
  it("notices a cold start that warms up, or a much colder way home", () => {
    expect(swingLine(hours((h) => ({ feels: h < 11 ? 3 : 13 })), t, true)).toBe("Cold at 8 AM, warmer by 11 AM.");
    expect(swingLine(hours((h) => ({ feels: h > 15 ? 4 : 12 })), t, true)).toBe("Much colder by 6 PM.");
    expect(swingLine(hours(), t, true)).toBeNull();
  });
});

describe("what changed", () => {
  const H = 3600_000;
  const seen = (at: number, kinds: string[], rain = 0, today = "2026-12-29", hour = 7): Seen => ({ at, kinds, rain, today, hour });
  const lastNight = seen(0, [], 10, "2026-12-28", 21);
  it("says rain has appeared, or gone, since last night", () => {
    expect(changeNote([lastNight], seen(10 * H, ["rain"], 80))).toBe("Changed since last night: rain now expected.");
    expect(changeNote([seen(0, ["rain"], 90, "2026-12-28", 21)], seen(10 * H, [], 10))).toBe("Changed since last night: rain no longer expected.");
  });
  it("ignores a chance hovering at the line, and a look from minutes ago", () => {
    expect(changeNote([seen(0, [], 68)], seen(10 * H, ["rain"], 71))).toBeNull();
    expect(changeNote([seen(10 * H, [], 0)], seen(10 * H + 60_000, ["rain"], 90))).toBeNull();
  });
  it("does not announce something already over", () => {
    expect(changeNote([lastNight], { ...seen(10 * H, ["gale"]), ahead: [] })).toBeNull();
  });
  it("keeps the note while the same change is fresh", () => {
    const history = remember([lastNight], seen(10 * H, ["rain"], 80));
    expect(changeNote(history, seen(11 * H, ["rain"], 80))).toBe("Changed since last night: rain now expected.");
  });
});
