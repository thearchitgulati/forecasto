// WMO weather codes → labels, icon kind and sky (background) kind.

export type IconKind =
  | "sun"
  | "moon"
  | "partly-day"
  | "partly-night"
  | "cloud"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "storm";

export type SkyKind =
  | "clear-day"
  | "clear-night"
  | "cloudy"
  | "cloudy-night"
  | "rain"
  | "snow"
  | "storm"
  | "fog"
  | "heat"
  | "haze";

const LABELS: Record<number, string> = {
  0: "Clear",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Cloudy",
  45: "Fog",
  48: "Freezing fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  56: "Freezing drizzle",
  57: "Freezing drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Freezing rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Showers",
  81: "Showers",
  82: "Heavy showers",
  85: "Snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorms",
  96: "Thunderstorms with hail",
  99: "Thunderstorms with hail",
};

export function conditionLabel(code: number, isDay = true): string {
  if (code === 0 || code === 1) return isDay ? (code === 0 ? "Sunny" : "Mostly sunny") : LABELS[code];
  return LABELS[code] ?? "—";
}

export function iconKind(code: number, isDay = true): IconKind {
  if (code === 0) return isDay ? "sun" : "moon";
  if (code === 1 || code === 2) return isDay ? "partly-day" : "partly-night";
  if (code === 3) return "cloud";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  return "cloud";
}

export function skyKind(code: number, isDay: boolean, feels: number, aqi: number | null): SkyKind {
  const icon = iconKind(code, isDay);
  if (icon === "storm") return "storm";
  if (icon === "rain" || icon === "drizzle") return "rain";
  if (icon === "snow") return "snow";
  if (icon === "fog") return "fog";
  if (aqi !== null && aqi >= 151) return "haze";
  if (isDay && feels >= 35) return "heat";
  if (icon === "cloud") return isDay ? "cloudy" : "cloudy-night";
  return isDay ? "clear-day" : "clear-night";
}

export function isWet(code: number): boolean {
  const k = iconKind(code);
  return k === "rain" || k === "drizzle" || k === "storm" || k === "snow";
}

/** Night and storm skies are dark: text and icons on them switch to light. */
export function isDarkSky(kind: SkyKind): boolean {
  return kind === "clear-night" || kind === "cloudy-night" || kind === "storm";
}
