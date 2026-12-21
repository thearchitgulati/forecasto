import type { Units } from "./types";

export type Thresholds = {
  tooColdToBike: number; // C1, feels-like °C
  carryJacket: number; // C3
  hotRide: number; // H2
  extremeHeat: number; // H1
};

// Draft values from the PRD, to be checked with local users after launch.
export const THRESHOLDS: Record<string, Thresholds> = {
  CA: { tooColdToBike: -10, carryJacket: 5, hotRide: 28, extremeHeat: 32 },
  US: { tooColdToBike: 0, carryJacket: 12, hotRide: 32, extremeHeat: 38 },
  GB: { tooColdToBike: 2, carryJacket: 12, hotRide: 26, extremeHeat: 30 },
  AU: { tooColdToBike: 8, carryJacket: 15, hotRide: 33, extremeHeat: 40 },
  IN: { tooColdToBike: 10, carryJacket: 18, hotRide: 38, extremeHeat: 45 },
};

export const LAUNCH_COUNTRIES = Object.keys(THRESHOLDS);

export function isLaunchCountry(code: string | undefined): boolean {
  return !!code && code.toUpperCase() in THRESHOLDS;
}

export function thresholdsFor(code: string): Thresholds | null {
  return THRESHOLDS[code.toUpperCase()] ?? null;
}

/** Default units by country: °F and mph in the US, °C and mph in the UK, °C and km/h elsewhere. */
export function defaultUnits(code: string | undefined): Units {
  switch ((code ?? "").toUpperCase()) {
    case "US":
    case "LR":
    case "MM":
      return { temp: "f", wind: "mph" };
    case "GB":
      return { temp: "c", wind: "mph" };
    default:
      return { temp: "c", wind: "kmh" };
  }
}

/** Launch countries use a 12-hour clock; elsewhere 24-hour. */
export function uses12h(code: string | undefined): boolean {
  return isLaunchCountry(code);
}
