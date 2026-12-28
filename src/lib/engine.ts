// Forecasto rules engine (v1): 12 scenarios from the PRD, no AI.
// Windows → match → filter by travel mode → rank → top 3.

import type { Hour, Mode, Prefs, Priority, Recommendation, Units, Weather } from "./types";
import { thresholdsFor, type Personal } from "./regions";
import { fmtVisibility, fogLevel } from "./fog";
import { iceRisk, isSnow } from "./snow";
import { fmtTemp, fmtTime, fmtWind, localStamp, minutesOf, nowStamp, stampToLocal, dayOfWeek } from "./format";
import { addDays, isOvernight, retDate, shiftRunning } from "./shift";

export const DEFAULT_PREFS: Prefs = {
  name: "",
  modes: ["car", "walk"],
  leave: "08:00",
  ret: "18:00",
  days: [1, 2, 3, 4, 5],
};

export type EngineResult = {
  /** "today" or "tomorrow": after the trip home, advice looks ahead to tomorrow. */
  target: "today" | "tomorrow";
  targetDate: string;
  /** The date the trip out is on. Yesterday while a night shift is still running. */
  tripDate: string;
  commuteDay: boolean;
  recommendations: Recommendation[];
};

type Ctx = {
  prefs: Prefs;
  units: Units;
  t: Personal;
  h12: boolean;
  morning: Hour[]; // empty when the morning window has passed
  ret: Hour[]; // empty on non-commute days
  leaveStamp: number;
  hours: Hour[];
  retHours: Hour[]; // the forecast the trip home comes from
  targetDate: string;
  modes: Set<Mode>;
};

type Scenario = {
  id: string;
  priority: Priority;
  modes: Mode[] | "all";
  run: (c: Ctx) => Omit<Recommendation, "id" | "priority"> | null;
};

const maxBy = (hs: Hour[], f: (h: Hour) => number) => hs.reduce<Hour | null>((m, h) => (!m || f(h) > f(m) ? h : m), null);
const minBy = (hs: Hour[], f: (h: Hour) => number) => hs.reduce<Hour | null>((m, h) => (!m || f(h) < f(m) ? h : m), null);
const avg = (hs: Hour[], f: (h: Hour) => number) => hs.reduce((s, h) => s + f(h), 0) / hs.length;
const both = (c: Ctx) => [...c.morning, ...c.ret];
const time = (c: Ctx, h: Hour | string) => fmtTime(typeof h === "string" ? h : h.time, c.h12, true);
const plusHour = (t: string) => stampToLocal(localStamp(t) + 60);
/** Another way to travel, only ever one the user said they use. Null when there is none. */
const altMode = (c: Ctx) => (c.modes.has("transit") ? "metro or bus" : c.modes.has("car") ? "car" : null);

/**
 * On a commute day, when a problem at leaving time is forecast to be over within three hours:
 * a sentence suggesting the later time. Empty when waiting would not help.
 */
function waitTip(c: Ctx, bad: (h: Hour) => boolean): string {
  if (!c.morning.length || !c.ret.length) return "";
  const leaveHour = Math.floor(c.leaveStamp / 60) * 60;
  const upcoming = c.hours.filter((h) => localStamp(h.time) >= leaveHour && localStamp(h.time) <= leaveHour + 240);
  if (!upcoming.length || !bad(upcoming[0])) return "";
  // Clear for that hour and the next, so it isn't just a short gap.
  const i = upcoming.findIndex((h, k) => k > 0 && k <= 3 && !bad(h) && (!upcoming[k + 1] || !bad(upcoming[k + 1])));
  return i > 0 ? ` If you can go later, it should clear by ${time(c, upcoming[i])}.` : "";
}

/** What to do about poor visibility, for the most exposed way the user travels. */
const fogAdvice = (c: Ctx) =>
  c.modes.has("car")
    ? "Allow extra time, drive slowly with low beams and keep your distance."
    : c.modes.has("bike")
      ? "Use lights and reflective gear, or travel another way."
      : c.modes.has("walk")
        ? "Cross roads with extra care; drivers may not see you."
        : "Allow extra time; services may be delayed.";

/** What to do on snow or ice, for the most exposed way the user travels. */
const slipAdvice = (c: Ctx) =>
  c.modes.has("bike")
    ? `Don’t ride if you can avoid it${altMode(c) ? `; take the ${altMode(c)}` : ""}.`
    : c.modes.has("car")
      ? "Brake early, leave a bigger gap and take corners slowly."
      : c.modes.has("walk")
        ? "Wear shoes with grip and take short steps."
        : "Allow extra time and watch your step.";

/** Rain the user would call rain: snow has its own advice. */
const rainy = (h: Hour, atLeast: number) => h.pop >= atLeast && !isSnow(h);

export const SCENARIOS: Scenario[] = [
  {
    id: "I1",
    priority: 0,
    modes: "all",
    run: (c) => {
      const risk = (h: Hour) => iceRisk(h, c.hours);
      // Trip home may use Work's forecast, so each leg is judged against its own earlier hours.
      const legs = [
        ...c.morning.map((h) => ({ h, ice: iceRisk(h, c.hours) })),
        ...c.ret.map((h) => ({ h, ice: iceRisk(h, c.retHours) })),
      ].filter((x) => x.ice);
      const first = legs.find((x) => x.ice === "freezing-rain") ?? legs[0];
      if (!first) return null;
      const freezing = first.ice === "freezing-rain";
      const what = freezing
        ? `Freezing rain is forecast around ${time(c, first.h)}, and it turns to ice on roads and paths.`
        : `It’s freezing after rain or snow, so roads and paths may be icy around ${time(c, first.h)}.`;
      return {
        headline: "Watch for ice.",
        emphasis: "ice.",
        detail: `${what} ${slipAdvice(c)}${waitTip(c, (h) => risk(h) !== null)}`,
        footer: { label: freezing ? "Freezing rain" : "Temperature", value: freezing ? time(c, first.h) : fmtTemp(first.h.temp, c.units) },
      };
    },
  },
  {
    id: "F1",
    priority: 0,
    modes: "all",
    run: (c) => {
      const foggy = both(c).filter((h) => fogLevel(h));
      const worst = minBy(foggy, (h) => h.visibility ?? Infinity);
      if (!worst) return null;
      const dense = fogLevel(worst) === "dense";
      // A fog code can come with a higher visibility figure: don't quote a number that doesn't sound like fog.
      const low = worst.visibility !== null && worst.visibility < 1000 ? fmtVisibility(worst.visibility, c.units) : null;
      const seen = low ? `Visibility may drop to about ${low}` : "Fog is expected";
      return {
        headline: dense ? "Go slow in fog." : "Fog on your way.",
        emphasis: dense ? "fog." : "Fog",
        detail: `${seen} around ${time(c, worst)}. ${fogAdvice(c)}${waitTip(c, (h) => fogLevel(h) !== null)}`,
        footer: low ? { label: "Visibility", value: low } : { label: "Fog around", value: time(c, worst) },
      };
    },
  },
  {
    id: "S1",
    priority: 0,
    modes: "all",
    run: (c) => {
      const first = both(c).find((h) => isSnow(h));
      if (!first) return null;
      return {
        headline: "Allow for snow.",
        emphasis: "snow.",
        detail: `Snow is forecast around ${time(c, first)}. ${slipAdvice(c)}${waitTip(c, isSnow)}`,
        footer: { label: "Snow around", value: time(c, first) },
      };
    },
  },
  {
    id: "T1",
    priority: 0,
    modes: "all",
    run: (c) => {
      const first = both(c).find((h) => h.code >= 95);
      if (!first) return null;
      return {
        headline: "Storms on your way.",
        emphasis: "Storms",
        detail: `Thunderstorms are forecast around ${time(c, first)}. If you can, stay indoors until they pass.${waitTip(c, (h) => h.code >= 95)}`,
        footer: { label: "Storms around", value: time(c, first) },
      };
    },
  },
  {
    id: "R5",
    priority: 1,
    modes: "all",
    run: (c) => {
      const heavy = both(c).find((h) => !isSnow(h) && h.precip >= 7);
      if (!heavy) return null;
      return {
        headline: "Heavy rain on your way.",
        emphasis: "Heavy",
        detail: `A downpour is forecast around ${time(c, heavy)}. ${c.modes.has("car") ? "Watch for flooded roads and don’t drive through water." : "Allow extra time and avoid flooded spots."}${waitTip(c, (h) => h.precip >= 2)}`,
        footer: { label: "Heaviest rain", value: time(c, heavy) },
      };
    },
  },
  {
    id: "R1",
    priority: 1,
    modes: ["bike", "walk"],
    run: (c) => {
      const wet = c.morning.filter((h) => rainy(h, c.t.rainLikely));
      if (!wet.length) return null;
      const chance = Math.max(...wet.map((h) => h.pop));
      // Say what helps and what the other option is. Whether to go is theirs to decide.
      const bike = c.modes.has("bike");
      const alt = altMode(c);
      const tip = `${bike ? "If you ride: waterproofs and lights." : "Take an umbrella or raincoat."}${alt ? ` The ${alt} keeps you dry.` : ""}`;
      return {
        headline: bike ? "Rainy ride today." : "Wet walk today.",
        emphasis: bike ? "Rainy" : "Wet",
        detail: `Rain is likely ${time(c, wet[0])}–${time(c, plusHour(wet[wet.length - 1].time))} (${chance}%). ${tip}${waitTip(c, (h) => rainy(h, 50))}`,
        footer: { label: "Rain starts", value: time(c, wet[0]) },
      };
    },
  },
  {
    id: "R2",
    priority: 1,
    modes: ["car"],
    run: (c) => {
      const wet = c.morning.filter((h) => rainy(h, c.t.rainLikely));
      if (!wet.length) return null;
      return {
        headline: "Leave 10 minutes early.",
        emphasis: "early",
        detail: `Rain ${time(c, wet[0])}–${time(c, plusHour(wet[wet.length - 1].time))} usually slows traffic. Leave 10 minutes early.${waitTip(c, (h) => rainy(h, 50))}`,
        footer: { label: "Rain from", value: time(c, wet[0]) },
      };
    },
  },
  {
    id: "R3",
    priority: 2,
    modes: "all",
    run: (c) => {
      if (!c.ret.length) return null;
      if (c.morning.some((h) => h.pop >= c.t.rainPossible)) return null; // morning must be dry
      const peak = maxBy(c.ret.filter((h) => !isSnow(h)), (h) => h.pop);
      if (!peak || peak.pop < c.t.rainPossible) return null;
      const likely = peak.pop >= c.t.rainLikely;
      return {
        headline: likely ? "Pack an umbrella for later." : "Carry an umbrella.",
        emphasis: "umbrella",
        detail: likely
          ? `Rain is likely around ${time(c, peak)} (${peak.pop}%) when you head home. Take an umbrella or raincoat, or plan another way back.`
          : `${c.morning.length ? "Dry when you leave, but there’s" : "There’s"} a ${peak.pop}% chance of rain around ${time(c, peak)} when you head home. Carry an umbrella or raincoat.`,
        footer: { label: `${peak.pop}% chance of rain`, value: time(c, peak) },
      };
    },
  },
  {
    id: "R4",
    priority: 1,
    modes: "all",
    run: (c) => {
      if (!c.morning.length) return null;
      const from = c.leaveStamp;
      const start = c.hours.find((h) => {
        const s = localStamp(h.time);
        return s >= from && s <= from + 30 && rainy(h, 50) && h.precip >= 0.2;
      });
      if (!start) return null;
      const before = c.hours.find((h) => localStamp(h.time) === localStamp(start.time) - 60);
      if (before && before.pop >= 50) return null; // already raining, not starting
      return {
        headline: "Leave a little earlier.",
        emphasis: "earlier",
        detail: `Rain starts around ${time(c, start)}. Leave 10 minutes earlier to stay dry.`,
        footer: { label: "Rain starts", value: time(c, start) },
      };
    },
  },
  {
    id: "C1",
    priority: 1,
    modes: ["bike"],
    run: (c) => {
      const cold = minBy(both(c), (h) => h.feels);
      if (!cold || cold.feels > c.t.tooColdToBike) return null;
      const t = fmtTemp(cold.feels, c.units);
      const alt = altMode(c);
      // Cold and bad air on the same ride are one decision, so they are one message.
      const air = maxBy(both(c).filter((h) => h.aqi !== null), (h) => h.aqi!);
      const smog = air && air.aqi! >= c.t.aqi ? air.aqi! : null;
      const felt = `Feels like ${t} on your ride around ${time(c, cold)}`;
      return {
        headline: smog === null ? "Cold ride today." : "Cold, smoggy ride today.",
        emphasis: "Cold",
        detail:
          smog === null
            ? `${felt}. If you ride: gloves and warm layers.${alt ? ` The ${alt} keeps you warm.` : ""}`
            : `${felt}, and the air is ${smog >= 151 ? "unhealthy" : "poor for sensitive people"} (AQI ${smog}). If you ride: gloves, warm layers and a mask.${alt ? ` The ${alt} avoids both.` : ""}`,
        footer: { label: "Feels like", value: t },
      };
    },
  },
  {
    id: "C2",
    priority: 2,
    modes: "all",
    run: (c) => {
      if (!c.morning.length || !c.ret.length) return null;
      const m = avg(c.morning, (h) => h.temp);
      const r = avg(c.ret, (h) => h.temp);
      if (m - r < 8) return null;
      return {
        headline: "Bring a jacket for later.",
        emphasis: "jacket",
        detail: `${fmtTemp(m, c.units)} when you leave but ${fmtTemp(r, c.units)} when you head home. Carry a jacket.`,
        footer: { label: "Heading home", value: fmtTemp(r, c.units) },
      };
    },
  },
  {
    id: "C3",
    priority: 2,
    modes: "all",
    run: (c) => {
      // Both trips count: once the morning has passed, the way home can still be cold.
      const cold = minBy(both(c), (h) => h.feels);
      if (!cold || cold.feels > c.t.carryJacket) return null;
      const t = fmtTemp(cold.feels, c.units);
      const homeward = !c.morning.includes(cold) && c.ret.includes(cold);
      return {
        headline: "Wear a warm jacket.",
        emphasis: "warm",
        detail: homeward ? `Cold on the way home, feels like ${t}. Take a warm jacket.` : `Cold ${isOvernight(c.prefs) ? "when you leave" : "morning"}, feels like ${t}. Wear a warm jacket.`,
        footer: { label: "Feels like", value: t },
      };
    },
  },
  {
    id: "H1",
    priority: 0,
    modes: "all",
    run: (c) => {
      if (!c.morning.length) return null;
      const at = c.hours.find((h) => localStamp(h.time) === Math.floor(c.leaveStamp / 60) * 60);
      if (!at || at.feels < c.t.extremeHeat) return null;
      const later = c.hours.find((h) => {
        const d = localStamp(h.time) - localStamp(at.time);
        return d > 0 && d <= 120 && h.feels < c.t.extremeHeat;
      });
      if (!later) return null;
      return {
        headline: "Wait out the heat.",
        emphasis: "heat",
        detail: `Feels like ${fmtTemp(at.feels, c.units)} until ${time(c, later)}. If you can, leave after ${time(c, later)}, when it drops to ${fmtTemp(later.feels, c.units)}.`,
        footer: { label: "Cooler after", value: time(c, later) },
      };
    },
  },
  {
    id: "H2",
    priority: 2,
    modes: ["bike", "walk"],
    run: (c) => {
      const hot = maxBy(both(c), (h) => h.feels);
      if (!hot || hot.feels < c.t.hotRide) return null;
      const t = fmtTemp(hot.feels, c.units);
      return {
        headline: "Hot trip today.",
        emphasis: "Hot",
        detail: `Hot ride, feels like ${t}. Carry water${altMode(c) ? `, or take the ${altMode(c)}` : " and take it easy"}.`,
        footer: { label: "Feels like", value: t },
      };
    },
  },
  {
    id: "W1",
    priority: 0,
    modes: "all",
    run: (c) => {
      const start = localStamp(`${c.targetDate}T22:00`);
      const night = c.hours.filter((h) => {
        const s = localStamp(h.time);
        return s >= start && s <= start + 5 * 60;
      });
      const peak = maxBy(night, (h) => h.gust);
      if (!peak || peak.gust < 60) return null;
      const g = fmtWind(peak.gust, c.units);
      return {
        headline: "Stay in late tonight.",
        emphasis: "late",
        detail: `Gusts up to ${g} after ${time(c, "22:00")}. Avoid going out late tonight.`,
        footer: { label: "Gusts", value: g },
      };
    },
  },
  {
    id: "W2",
    priority: 1,
    modes: ["bike"],
    run: (c) => {
      const peak = maxBy(both(c), (h) => h.gust);
      if (!peak || peak.gust < 40) return null;
      const g = fmtWind(peak.gust, c.units);
      return {
        headline: "Gusty ride today.",
        emphasis: "Gusty",
        detail: `Strong gusts on your ride (${g}). Allow extra time${altMode(c) ? ` or take the ${altMode(c)}` : ""}.`,
        footer: { label: "Gusts", value: g },
      };
    },
  },
  {
    id: "W3",
    priority: 1,
    modes: ["car", "walk", "transit"],
    run: (c) => {
      const peak = maxBy(both(c), (h) => h.gust);
      if (!peak || peak.gust < 60) return null;
      const g = fmtWind(peak.gust, c.units);
      return {
        headline: "Strong winds today.",
        emphasis: "Strong",
        detail: `Gusts up to ${g} around ${time(c, peak)}. Allow extra time and watch for falling branches and loose objects.`,
        footer: { label: "Gusts", value: g },
      };
    },
  },
  {
    id: "U1",
    priority: 3,
    modes: ["bike", "walk"],
    run: (c) => {
      const peak = maxBy(both(c), (h) => h.uv);
      if (!peak || peak.uv < 8) return null;
      return {
        headline: "Strong sun today.",
        emphasis: "sun",
        detail: `UV reaches ${Math.round(peak.uv)} around ${time(c, peak)}. Cover up and use sunscreen.`,
        footer: { label: "UV index", value: String(Math.round(peak.uv)) },
      };
    },
  },
  {
    id: "A2",
    priority: 1,
    modes: ["bike", "walk"],
    run: (c) => {
      const withAqi = both(c).filter((h) => h.aqi !== null);
      const peak = maxBy(withAqi, (h) => h.aqi!);
      if (!peak || peak.aqi! < c.t.aqi) return null;
      const bad = peak.aqi! >= 151;
      return {
        headline: bad ? "The air is unhealthy today." : "The air may bother you today.",
        emphasis: bad ? "unhealthy" : "bother",
        detail: `The air is ${bad ? "unhealthy" : "poor for sensitive people"} during your commute (AQI ${peak.aqi}). ${altMode(c) ? `Consider the ${altMode(c)} or wear a mask` : "Consider wearing a mask"}.`,
        footer: { label: "AQI", value: String(peak.aqi) },
      };
    },
  },
];

/** When one scenario matches, these are redundant and dropped. */
const SUPERSEDES: Record<string, string[]> = {
  I1: ["S1", "R1", "R2", "R4"], // the same advice twice, or rain tips that miss the real danger
  R1: ["R4"],
  R2: ["R4"],
  C1: ["C3", "A2"], // C1 already says it about the air
  C2: ["C3"], // one jacket tip is enough
  H1: ["H2"],
  T1: ["R4"],
  R5: ["R2", "R4"],
  W2: ["W3"],
};

function hoursBetween(hours: Hour[], from: number, to: number): Hour[] {
  // Hourly values cover the hour that starts at their time.
  return hours.filter((h) => {
    const s = localStamp(h.time);
    return s + 60 > from && s <= to;
  });
}

/** The forecast that applies to the trip home: Work's, when it is set and shares Home's time zone. */
export function returnForecast(home: Weather, work: Weather | null | undefined): Weather {
  return work && work.utcOffsetSeconds === home.utcOffsetSeconds ? work : home;
}

export function evaluate(
  weather: Weather,
  prefsIn: Partial<Prefs>,
  countryCode: string,
  units: Units,
  h12: boolean,
  now = Date.now(),
  /** Work's forecast, used for the trip home. Ignored if it is in another time zone. */
  work: Weather | null = null,
): EngineResult | null {
  const t = thresholdsFor(countryCode, prefsIn.sensitive);
  if (!t) return null; // outside launch countries: forecast only
  const prefs: Prefs = { ...DEFAULT_PREFS, ...prefsIn };
  if (!prefs.modes.length) prefs.modes = DEFAULT_PREFS.modes;

  const nowS = nowStamp(weather.utcOffsetSeconds, now);
  const today = stampToLocal(nowS).slice(0, 10);
  const leaveM = minutesOf(prefs.leave);
  const retM = minutesOf(prefs.ret);
  const dayStart = (d: string) => localStamp(`${d}T00:00`);

  const isCommute = (d: string) => prefs.days.includes(dayOfWeek(d));
  const endOfDay = (d: string) => dayStart(retDate(d, prefs)) + (isCommute(d) ? retM + 60 : 22 * 60);
  // Last night's shift comes first until its trip home has passed.
  const running = shiftRunning(nowS, prefs) && isCommute(addDays(today, -1));

  let target: "today" | "tomorrow" = "today";
  let targetDate = today;
  if (!running && nowS > (isCommute(today) ? endOfDay(today) : dayStart(today) + 22 * 60)) {
    target = "tomorrow";
    targetDate = stampToLocal(dayStart(today) + 24 * 60).slice(0, 10);
  }
  const tripDate = running ? addDays(today, -1) : targetDate;
  const commuteDay = isCommute(tripDate);
  const base = dayStart(targetDate);
  const from = target === "today" ? nowS : base;

  const retHourly = returnForecast(weather, work).hourly;
  let morning: Hour[];
  let ret: Hour[];
  let leaveStamp: number;
  if (commuteDay) {
    leaveStamp = dayStart(tripDate) + leaveM;
    const retStamp = dayStart(retDate(tripDate, prefs)) + retM;
    morning = leaveStamp + 30 < from ? [] : hoursBetween(weather.hourly, Math.max(leaveStamp - 30, from), leaveStamp + 30);
    ret = hoursBetween(retHourly, Math.max(retStamp - 60, from), retStamp + 60);
  } else {
    leaveStamp = Math.max(base + 7 * 60, from);
    morning = hoursBetween(weather.hourly, leaveStamp, base + 22 * 60);
    ret = [];
  }

  const ctx: Ctx = {
    prefs,
    units,
    t,
    h12,
    morning,
    ret,
    leaveStamp,
    hours: weather.hourly,
    retHours: retHourly,
    targetDate,
    modes: new Set(prefs.modes),
  };

  const matched: Recommendation[] = [];
  for (const s of SCENARIOS) {
    if (s.modes !== "all" && !s.modes.some((m) => ctx.modes.has(m))) continue;
    if (s.id === "A2" && !weather.aqiAvailable) continue;
    const r = s.run(ctx);
    if (r) matched.push({ id: s.id, priority: s.priority, ...r });
  }

  const dropped = new Set(matched.flatMap((r) => SUPERSEDES[r.id] ?? []));
  let recs = matched.filter((r) => !dropped.has(r.id)).sort((a, b) => a.priority - b.priority);

  if (target === "tomorrow") {
    recs = recs.map((r) => ({
      ...r,
      headline: r.headline.replace(/today/g, "tomorrow").replace(/tonight/g, "tomorrow night"),
      detail: r.detail.replace(/today/g, "tomorrow").replace(/tonight/g, "tomorrow night"),
    }));
  }
  if (!commuteDay) {
    recs = recs.map((r) => ({ ...r, detail: r.detail.replace(/ on your ride| during your commute/g, " today") }));
  }

  return { target, targetDate, tripDate, commuteDay, recommendations: recs.slice(0, 3) };
}
