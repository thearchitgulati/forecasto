// Snow and ice. We read the forecast only, not road conditions, so ice is always "may be".

import type { Hour } from "./types";

export type Ice = "freezing-rain" | "icy" | null;

const SNOW = [71, 73, 75, 77, 85, 86];
const FREEZING = [56, 57, 66, 67];
const HOUR_MS = 3_600_000;

export const isSnow = (h: Pick<Hour, "code">) => SNOW.includes(h.code);

/**
 * Freezing rain, or at/below freezing with rain or snow in this hour or the 12 before it.
 * `hours` is the whole forecast, which starts the day before today.
 */
export function iceRisk(h: Pick<Hour, "time" | "code" | "temp">, hours: Pick<Hour, "time" | "code" | "precip">[]): Ice {
  if (FREEZING.includes(h.code)) return "freezing-rain";
  if (h.temp > 0) return null;
  const at = Date.parse(`${h.time}Z`);
  const wet = hours.filter((x) => {
    const age = at - Date.parse(`${x.time}Z`);
    return age >= 0 && age <= 12 * HOUR_MS && (x.precip >= 0.2 || isSnow(x));
  });
  return wet.length ? "icy" : null;
}
