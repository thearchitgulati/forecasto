// A plan is anything with a time that the weather can get in the way of: a school run, washing on the
// line, a Saturday picnic. It is judged by the same rules as the commute.

import type { Hour, Prefs, Sensitivity, Units, Weather } from "./types";
import { thresholdsFor } from "./regions";
import { judgeHour, sentence, TITLE, type Kind, type Notable } from "./notable";
import { rainLine, span, swingLine } from "./windows";
import { isSnow } from "./snow";
import { dayOfWeek, fmtTime, localStamp, stampToLocal } from "./format";
import { addDays } from "./shift";

export type PlanKind = "school" | "washing" | "other";

export type Plan = {
  id: string;
  kind: PlanKind;
  name: string;
  days: number[]; // usual weekdays; empty for a one-off
  date?: string; // one-off, "YYYY-MM-DD"
  from: string; // "HH:MM"
  to: string;
};

export const MAX_PLANS = 5;

export const PRESETS: { kind: PlanKind; label: string; hint: string; name: string; days: number[]; from: string; to: string }[] = [
  { kind: "school", label: "School run", hint: "Judged when you drop off and when you pick up.", name: "School run", days: [1, 2, 3, 4, 5], from: "08:00", to: "15:00" },
  { kind: "washing", label: "Washing", hint: "Looks for 3 dry hours of daylight between these times.", name: "Washing", days: [0, 6], from: "08:00", to: "18:00" },
  { kind: "other", label: "Something else", hint: "Judged from start to finish.", name: "", days: [6], from: "11:00", to: "15:00" },
];

const DRY_HOURS = 3;
/** How far ahead a one-off gets an evening note before the day itself. */
export const EARLY_NOTE_DAYS = 3;

export const occursOn = (p: Plan, date: string) => (p.date ? p.date === date : p.days.includes(dayOfWeek(date)));

const startOf = (p: Plan, date: string) => localStamp(`${date}T${p.from.slice(0, 2)}:00`);
const endOf = (p: Plan, date: string) => localStamp(`${date}T${p.to.slice(0, 2)}:00`);

/** The next day the plan is on and not yet over, or null when a one-off has passed. */
export function nextDate(p: Plan, nowS: number): string | null {
  const today = stampToLocal(nowS).slice(0, 10);
  const open = (d: string) => endOf(p, d) + 60 > nowS;
  if (p.date) return p.date >= today && open(p.date) ? p.date : null;
  for (let i = 0; i < 8; i++) {
    const d = addDays(today, i);
    if (occursOn(p, d) && open(d)) return d;
  }
  return null;
}

export type PlanRead = {
  plan: Plan;
  date: string;
  /** True when the weather gets in the way. */
  bad: boolean;
  kind: Kind | null;
  text: string;
};

export type Conditions = { country: string; units: Units; h12: boolean; sensitive?: Sensitivity[] };

/** Null when the forecast doesn't reach that day yet, or the country has no local rules. */
export function readPlan(w: Weather, plan: Plan, date: string, c: Conditions, nowS?: number): PlanRead | null {
  const t = thresholdsFor(c.country, c.sensitive);
  if (!t) return null;
  const from = Math.max(startOf(plan, date), nowS === undefined ? 0 : Math.floor(nowS / 60) * 60);
  const to = endOf(plan, date);
  const all = span(w, startOf(plan, date), to);
  // The forecast must cover the whole plan, or it could call a day fine on half the hours.
  if (!all.length || localStamp(all[all.length - 1].time) < to) return null;
  // A school run is out of doors at its two ends; anything else from start to finish.
  const hours = plan.kind === "school" ? all.filter((h) => localStamp(h.time) === startOf(plan, date) || localStamp(h.time) === to) : all;
  const ahead = hours.filter((h) => localStamp(h.time) >= from);
  const prefs: Prefs = { name: "", modes: ["walk"], leave: plan.from, ret: plan.to, days: plan.days, sensitive: c.sensitive };
  const found = ahead.flatMap((h) => judgeHour(h, w, prefs, c.country, c.units, c.h12, { nowS }));
  const danger = found.find((n) => n.danger);
  const result = (bad: boolean, kind: Kind | null, text: string): PlanRead => ({ plan, date, bad, kind, text });
  const says = (n: Notable) => result(true, n.kind, sentence(n));
  if (danger) return says(danger);

  if (plan.kind === "washing") return washing(ahead, t, c.h12, result);

  const wet = ahead.filter((h) => !isSnow(h) && h.pop >= t.rainPossible);
  if (wet.length) {
    const line =
      plan.kind === "school"
        ? `Rain ${wet.some((h) => h.pop >= t.rainLikely) ? "likely" : "possible"} at ${wet.map((h) => fmtTime(h.time, c.h12, true)).join(" and ")}.`
        : rainLine(ahead, t, c.h12)!;
    return result(true, "rain", line);
  }
  if (found[0]) return says(found[0]);
  const swing = plan.kind === "school" ? null : swingLine(ahead, t, c.h12);
  return result(false, null, `Looks fine.${swing ? ` ${swing}` : ""}`);
}

function washing(hours: Hour[], t: NonNullable<ReturnType<typeof thresholdsFor>>, h12: boolean, result: (bad: boolean, kind: Kind | null, text: string) => PlanRead): PlanRead {
  const dry = (h: Hour) => h.isDay && !isSnow(h) && h.pop < t.rainPossible && h.precip < 0.2;
  let best: Hour[] = [];
  let run: Hour[] = [];
  for (const h of hours) {
    run = dry(h) ? [...run, h] : [];
    if (run.length > best.length) best = run;
  }
  if (best.length >= DRY_HOURS) {
    const end = stampToLocal(localStamp(best[best.length - 1].time) + 60);
    return result(false, null, `Good drying: dry from ${fmtTime(best[0].time, h12, true)} to ${fmtTime(end, h12, true)}.`);
  }
  const rain = rainLine(hours, t, h12);
  return result(true, rain ? "rain" : null, `Not a drying day. ${rain ?? "Too little daylight left."}`);
}

/** The headline for a plan the weather gets in the way of. */
export function planHeadline(r: PlanRead, when: string): { headline: string; emphasis: string; detail: string } {
  if (r.plan.kind === "washing") return { headline: `No drying ${when}.`, emphasis: "No drying", detail: r.text };
  const title = r.kind ? TITLE[r.kind] : "Check";
  return { headline: `${title} ${when}.`, emphasis: title, detail: `${r.plan.name}: ${r.text}` };
}
