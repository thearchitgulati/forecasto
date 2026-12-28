import { describe, expect, it } from "vitest";
import { buildAlert, tripsDue, type AlertRecord, isStale } from "./alerts";
import type { Hour, Weather } from "./types";

// Monday 21 Dec 2026. The place is at UTC+0 unless a test says otherwise.
const DAY = "2026-12-21";
const at = (hm: string, d = DAY) => Date.parse(`${d}T${hm}:00Z`);

function weather(over: (time: string) => Partial<Hour> = () => ({}), utcOffsetSeconds = 0): Weather {
  const hourly: Hour[] = [];
  // A calm week behind, so there is something to compare with.
  const past = [14, 15, 16, 17, 18, 19, 20].map((n) => `2026-12-${n}`);
  for (const d of [...past, DAY, "2026-12-22"]) {
    for (let h = 0; h < 24; h++) {
      const time = `${d}T${String(h).padStart(2, "0")}:00`;
      hourly.push({ time, temp: 15, feels: 15, pop: 0, precip: 0, code: 1, gust: 10, uv: 1, visibility: 10000, isDay: h > 7 && h < 17, aqi: 30, ...over(time) });
    }
  }
  return {
    timezone: "UTC",
    utcOffsetSeconds,
    current: { time: `${DAY}T06:00`, temp: 15, feels: 15, humidity: 60, code: 1, wind: 5, gust: 10, isDay: false, aqi: 30, uv: 0 },
    hourly,
    daily: [],
    aqiAvailable: true,
    fetchedAt: 0,
  };
}

function record(over: Partial<AlertRecord> = {}): AlertRecord {
  return {
    id: "abc",
    sub: { endpoint: "https://push.example/abc", keys: { p256dh: "p", auth: "a" } },
    place: { lat: 51.51, lon: -0.13, countryCode: "GB" },
    prefs: { name: "Maya", modes: ["transit"], leave: "08:00", ret: "18:00", days: [1, 2, 3, 4, 5] },
    units: { temp: "c", wind: "mph" },
    h12: true,
    lead: 30,
    trips: { leave: true, ret: true },
    useName: true,
    offset: 0,
    sent: {},
    createdAt: Date.parse("2026-12-01"),
    ...over,
  };
}

const rainAt18 = (t: string) => (t === `${DAY}T18:00` ? { pop: 80, precip: 2, code: 63 } : {});

describe("tripsDue", () => {
  it("is due from the lead time until the trip starts, so a late run still delivers", () => {
    const r = record();
    expect(tripsDue(r, at("07:29"), 0)).toEqual([]);
    expect(tripsDue(r, at("07:30"), 0)).toEqual([{ trip: "leave", date: DAY }]);
    expect(tripsDue(r, at("07:44"), 0)).toEqual([{ trip: "leave", date: DAY }]);
    expect(tripsDue(r, at("07:59"), 0)).toEqual([{ trip: "leave", date: DAY }]);
    expect(tripsDue(r, at("08:00"), 0)).toEqual([]);
  });

  it("covers the return trip and respects the lead time", () => {
    expect(tripsDue(record({ lead: 60 }), at("17:00"), 0)).toEqual([{ trip: "ret", date: DAY }]);
    expect(tripsDue(record({ lead: 15 }), at("17:45"), 0)).toEqual([{ trip: "ret", date: DAY }]);
  });

  it("never fires once the trip time has passed", () => {
    expect(tripsDue(record({ lead: 15 }), at("08:00"), 0)).toEqual([]);
  });

  it("only fires once per trip per day", () => {
    expect(tripsDue(record({ sent: { leave: DAY } }), at("07:35"), 0)).toEqual([]);
    expect(tripsDue(record({ sent: { leave: "2026-12-18" } }), at("07:35"), 0)).toHaveLength(1);
  });

  it("skips days the user did not choose and trips switched off", () => {
    expect(tripsDue(record({ prefs: { ...record().prefs, days: [2, 3] } }), at("07:35"), 0)).toEqual([]);
    expect(tripsDue(record({ trips: { leave: false, ret: true } }), at("07:35"), 0)).toEqual([]);
  });

  it("uses the place's local time, not the server's", () => {
    // 02:35 UTC is 07:35 at UTC+5 (an Indian-style +5:30 would be 08:05, past the window).
    expect(tripsDue(record(), at("02:35"), 5 * 3600)).toEqual([{ trip: "leave", date: DAY }]);
    expect(tripsDue(record(), at("07:35"), 5 * 3600)).toEqual([]);
  });

  it("widens the window with slack for the pre-filter", () => {
    expect(tripsDue(record(), at("07:00"), 0)).toEqual([]);
    expect(tripsDue(record(), at("07:00"), 0, 60)).toHaveLength(1);
  });
});

describe("buildAlert", () => {
  it("stays silent when the trip looks fine", () => {
    expect(buildAlert(weather(), record(), "ret", DAY, at("17:35"))).toBeNull();
  });

  it("speaks up when the trip home has rain, in the app's own words", () => {
    const m = buildAlert(weather(rainAt18), record(), "ret", DAY, at("17:35"))!;
    expect(m.title).toMatch(/^Maya, /);
    expect(m.title.toLowerCase()).toContain("rain on your way home");
    expect(m.body.toLowerCase()).toContain("umbrella");
    expect(m.body).toContain("Dry until 6 PM, then rain likely.");
    expect(m.tag).toBe(`ret-${DAY}`);
    expect(m.url).toBe("/?alert=ret");
  });

  it("is neutral when the name is off or missing", () => {
    const off = buildAlert(weather(rainAt18), record({ useName: false }), "ret", DAY, at("17:35"))!;
    expect(off.title).not.toContain("Maya");
    expect(off.title.charAt(0)).toBe(off.title.charAt(0).toUpperCase());
    const none = buildAlert(weather(rainAt18), record({ prefs: { ...record().prefs, name: "  " } }), "ret", DAY, at("17:35"))!;
    expect(none.title).not.toMatch(/^,/);
  });

  it("falls back to a plain trip message outside the launch countries", () => {
    const m = buildAlert(weather((t) => (t === `${DAY}T08:00` ? { pop: 70, code: 63 } : {})), record({ place: { lat: 48.85, lon: 2.35, countryCode: "FR" } }), "leave", DAY, at("07:35"))!;
    expect(m.title).toBe("Maya, rain likely when you leave");
    expect(m.body).toContain("Gusts");
  });

  it("alerts on cold and on gusts, not only rain", () => {
    const cold = buildAlert(weather((t) => (t === `${DAY}T08:00` ? { temp: 3, feels: 1 } : {})), record(), "leave", DAY, at("07:35"));
    expect(cold).not.toBeNull();
    const gusty = buildAlert(weather((t) => (t === `${DAY}T08:00` ? { gust: 65 } : {})), record(), "leave", DAY, at("07:35"));
    expect(gusty).not.toBeNull();
  });

  it("returns null when the forecast has no hour for the trip", () => {
    expect(buildAlert({ ...weather(), hourly: [] }, record(), "leave", DAY, at("07:35"))).toBeNull();
  });
});

describe("Home and Work", () => {
  const rainy = weather(rainAt18);
  const dry = weather(() => ({}));

  it("judges the trip home by Work's forecast", () => {
    expect(buildAlert(dry, record(), "ret", DAY, at("17:35"))).toBeNull();
    expect(buildAlert(dry, record(), "ret", DAY, at("17:35"), rainy)).not.toBeNull();
    expect(buildAlert(rainy, record(), "ret", DAY, at("17:35"), dry)).toBeNull();
  });

  it("leaves the morning trip on Home's forecast", () => {
    const wetMorning = weather((t) => (t === `${DAY}T08:00` ? { pop: 90, precip: 2, code: 63 } : {}));
    expect(buildAlert(dry, record(), "leave", DAY, at("07:35"), wetMorning)).toBeNull();
  });

  it("ignores Work in another time zone", () => {
    const elsewhere = { ...rainy, utcOffsetSeconds: dry.utcOffsetSeconds + 3600 };
    expect(buildAlert(dry, record(), "ret", DAY, at("17:35"), elsewhere)).toBeNull();
  });
});

describe("old records", () => {
  it("are stale only after six months without the app or an alert", () => {
    const now = Date.parse("2027-08-01");
    const old = { createdAt: Date.parse("2026-12-01"), sent: {} };
    expect(isStale(old as never, now)).toBe(true);
    expect(isStale({ ...old, seenAt: Date.parse("2027-07-01") } as never, now)).toBe(false);
    expect(isStale({ ...old, sent: { leave: "2027-06-15" } } as never, now)).toBe(false);
  });
});

describe("night shift alerts", () => {
  // DAY is a Monday; shifts start Monday to Friday.
  const night = record({ prefs: { name: "", modes: ["bike"], leave: "21:30", ret: "06:30", days: [1, 2, 3, 4, 5] } });
  it("sends the trip home for shifts that started on a usual day", () => {
    expect(tripsDue(night, at("06:10", "2026-12-26"), 0)).toEqual([{ trip: "ret", date: "2026-12-26" }]); // Friday's shift
    expect(tripsDue(night, at("06:10", DAY), 0)).toEqual([]); // Sunday night wasn't one
  });
  it("catches a trip just after midnight from the evening before", () => {
    const late = record({ prefs: { name: "", modes: ["bike"], leave: "16:00", ret: "00:15", days: [1] } });
    expect(tripsDue(late, at("23:50", DAY), 0)).toEqual([{ trip: "ret", date: "2026-12-22" }]);
  });
});

describe("the evening message", () => {
  const eve = "2026-12-20"; // Sunday, before the Monday in question
  const weekdays = record();
  it("is due the evening before a usual day, once", () => {
    expect(tripsDue(weekdays, at("20:05", eve), 0)).toEqual([{ trip: "evening", date: DAY }]);
    expect(tripsDue({ ...weekdays, sent: { evening: DAY } }, at("20:05", eve), 0)).toEqual([]);
    expect(tripsDue(weekdays, at("20:05", "2026-12-18"), 0)).toEqual([]); // Saturday isn't one
    expect(tripsDue({ ...weekdays, evening: "18:00" }, at("18:05", eve), 0)).toHaveLength(1);
  });
  it("comes a few hours before a night shift instead", () => {
    const night = record({ prefs: { ...record().prefs, leave: "21:30", ret: "06:30" } });
    expect(tripsDue(night, at("18:40"), 0)).toEqual([{ trip: "evening", date: DAY }]);
  });
  it("stays quiet when tomorrow is like the week, even if it is cold every day", () => {
    const winter = weather(() => ({ temp: 4, feels: 2 }));
    expect(buildAlert(winter, weekdays, "evening", DAY, at("20:05", eve))).toBeNull();
  });
  it("says what stands out, and only changes follow", () => {
    const w = weather((t) => (t.startsWith(DAY) ? { temp: 6, feels: 4 } : {}));
    const m = buildAlert(w, weekdays, "evening", DAY, at("20:05", eve))!;
    expect(m.title).toBe("Maya, colder tomorrow");
    expect(m.body).toContain("11° colder than today at 8 AM.");
    const told = { ...weekdays, told: { date: DAY, kinds: m.kinds } };
    expect(buildAlert(w, told, "leave", DAY, at("07:35"))).toBeNull();
    const foggy = weather((t) => (t.startsWith(DAY) ? { temp: 6, feels: 4, visibility: 400 } : {}));
    expect(buildAlert(foggy, told, "leave", DAY, at("07:35"))!.title).toBe("Maya, fog when you leave");
  });
});

describe("plans", () => {
  const rainAtNoon = (t: string) => (t === `${DAY}T12:00` ? { pop: 90, code: 63 } : {});
  const picnic = { id: "p", kind: "other" as const, name: "Picnic", days: [], date: DAY, from: "11:00", to: "15:00" };
  const retired = record({ trips: { leave: false, ret: false }, prefs: { ...record().prefs, days: [] }, plans: [picnic] });
  const evening = at("20:05") - 86400_000;

  it("sends the evening message to someone with a plan and no commute", () => {
    expect(tripsDue(retired, evening, weather().utcOffsetSeconds)).toContainEqual({ trip: "evening", date: DAY });
    const m = buildAlert(weather(rainAtNoon), retired, "evening", DAY, evening)!;
    expect(m.title).toBe("Maya, rain for Picnic tomorrow");
    expect(m.body).toContain("Picnic: Dry until 12 PM, rain likely to 1 PM.");
  });
  it("says nothing when the plan is fine", () => {
    expect(buildAlert(weather(), retired, "evening", DAY, evening)).toBeNull();
  });
});
