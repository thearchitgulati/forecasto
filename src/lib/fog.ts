// Fog and low visibility. Bands follow the usual meteorological ones: fog is under 1 km,
// dense fog under 200 m.

import type { Hour, Units } from "./types";

export type Fog = "dense" | "fog" | null;

export function fogLevel(h: Pick<Hour, "visibility" | "code">): Fog {
  const v = h.visibility ?? Infinity;
  if (v < 200) return "dense";
  if (v < 1000 || h.code === 45 || h.code === 48) return "fog";
  return null;
}

/** Visibility in the units that go with the user's wind speed, rounded because a forecast is not that exact. */
export function fmtVisibility(metres: number, units: Units): string {
  if (units.wind === "mph") return metres < 400 ? `${Math.max(1, Math.round((metres * 3.281) / 50)) * 50} ft` : `${(metres / 1609).toFixed(1)} mi`;
  return metres < 1000 ? `${Math.max(1, Math.round(metres / 50)) * 50} m` : `${(metres / 1000).toFixed(1)} km`;
}

/** Forecast visibility for the current hour, or null when there is no figure. */
export function visibilityNow(w: { current: { time: string }; hourly: Pick<Hour, "time" | "visibility">[] }): number | null {
  return w.hourly.find((h) => h.time.slice(0, 13) === w.current.time.slice(0, 13))?.visibility ?? null;
}
