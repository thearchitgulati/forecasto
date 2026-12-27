// Local knowledge about a city's seasonal risks, taken only from official sources. It never warns on
// its own: an entry shows only when the live forecast has that risk too. Entries live in season-data.ts.

import type { Weather } from "./types";
import { fogLevel } from "./fog";
import { thresholdsFor } from "./regions";
import { iceRisk, isSnow } from "./snow";

export type RiskKind = "ice" | "snow" | "cold" | "fog" | "heat" | "flood" | "air" | "cyclone" | "storm" | "uv" | "other";

export type SeasonRisk = {
  city: string; // a key of CITIES
  months: number[]; // 1 = January
  risk: RiskKind;
  text: string; // what to expect
  advice: string; // what to do, as the source says
  sourceName: string;
  url: string;
  checked: string; // YYYY-MM-DD the source was last read
};

export const CITIES: Record<string, { name: string; lat: number; lon: number }> = {
  delhi: { name: "Delhi NCR", lat: 28.61, lon: 77.21 },
  mumbai: { name: "Mumbai", lat: 19.08, lon: 72.88 },
  bengaluru: { name: "Bengaluru", lat: 12.97, lon: 77.59 },
  kolkata: { name: "Kolkata", lat: 22.57, lon: 88.36 },
  chennai: { name: "Chennai", lat: 13.08, lon: 80.27 },
  hyderabad: { name: "Hyderabad", lat: 17.39, lon: 78.49 },
  newyork: { name: "New York", lat: 40.71, lon: -74.01 },
  chicago: { name: "Chicago", lat: 41.88, lon: -87.63 },
  losangeles: { name: "Los Angeles", lat: 34.05, lon: -118.24 },
  houston: { name: "Houston", lat: 29.76, lon: -95.37 },
  toronto: { name: "Toronto", lat: 43.65, lon: -79.38 },
  montreal: { name: "Montreal", lat: 45.5, lon: -73.57 },
  vancouver: { name: "Vancouver", lat: 49.28, lon: -123.12 },
  london: { name: "London", lat: 51.51, lon: -0.13 },
  manchester: { name: "Manchester", lat: 53.48, lon: -2.24 },
  sydney: { name: "Sydney", lat: -33.87, lon: 151.21 },
  melbourne: { name: "Melbourne", lat: -37.81, lon: 144.96 },
  brisbane: { name: "Brisbane", lat: -27.47, lon: 153.03 },
};

const RADIUS_KM = 50;
const MAX_AGE_DAYS = 456; // about 15 months: an entry nobody has rechecked hides itself
export const MAX_SHOWN = 2;
/** Most dangerous first. */
const ORDER: RiskKind[] = ["cyclone", "ice", "flood", "fog", "snow", "cold", "heat", "storm", "air", "uv", "other"];
/** Feels-like °C at or below which local cold advice shows. Our own levels, not a weather service's. */
const EXTREME_COLD: Record<string, number> = { CA: -25, US: -18, GB: -5, AU: 0, IN: 5 };

const OFFICIAL_SUFFIXES = [".gov", ".gov.in", ".nic.in", ".gov.uk", ".gov.au", ".gc.ca", ".gov.on.ca", ".gouv.qc.ca", ".gov.bc.ca"];
/** Official bodies whose sites are not on a government suffix. */
const OFFICIAL_HOSTS = ["www.kmcgov.in", "nychazardmitigation.com", "houstonhealth.org", "canada.ca", "toronto.ca", "montreal.ca", "vancouver.ca", "nhs.uk", "metoffice.gov.uk"];

function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const rad = Math.PI / 180;
  const x = (b.lon - a.lon) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * 6371;
}

export function cityFor(place: { lat: number; lon: number }): string | null {
  const near = Object.entries(CITIES)
    .map(([key, c]) => ({ key, d: km(place, c) }))
    .filter((c) => c.d <= RADIUS_KM)
    .sort((a, b) => a.d - b.d);
  return near[0]?.key ?? null;
}

/** Sources must be government or other official public bodies. */
export function isOfficial(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const host = u.hostname;
    return OFFICIAL_SUFFIXES.some((x) => host.endsWith(x)) || OFFICIAL_HOSTS.some((h) => host === h || host === `www.${h}` || (!h.startsWith("www.") && host.endsWith(`.${h}`)));
  } catch {
    return false;
  }
}

/** Which risks the forecast for the next 24 hours actually shows. */
export function liveRisks(w: Weather, countryCode: string, nowStampText: string): Set<RiskKind> {
  const out = new Set<RiskKind>();
  const from = w.hourly.findIndex((h) => h.time >= nowStampText.slice(0, 13));
  if (from < 0) return out;
  const next = w.hourly.slice(from, from + 24);
  const hot = thresholdsFor(countryCode)?.hotRide ?? 35;
  const rain = next.reduce((sum, h) => sum + h.precip, 0);
  if (next.some((h) => fogLevel(h))) out.add("fog");
  if (next.some((h) => h.feels >= hot)) out.add("heat");
  // Heavy rain: a lot over the day, or a downpour in one hour.
  if (rain >= 50 || next.some((h) => h.precip >= 10)) out.add("flood");
  if (next.some((h) => h.code >= 95)) out.add("storm");
  if (next.some((h) => h.gust >= 60) && rain >= 20) out.add("cyclone");
  if (next.some((h) => (h.aqi ?? 0) >= 151)) out.add("air");
  if (next.some((h) => isSnow(h))) out.add("snow");
  if (next.some((h) => iceRisk(h, w.hourly))) out.add("ice");
  if (next.some((h) => h.feels <= (EXTREME_COLD[countryCode.toUpperCase()] ?? -18))) out.add("cold");
  if (next.some((h) => h.uv >= 8)) out.add("uv");
  return out; // "other" has no live signal, so it never shows
}

/** The risks to show for a place on a date ("YYYY-MM-DD" at that place), limited to those live now. */
export function seasonRisks(entries: SeasonRisk[], place: { lat: number; lon: number }, date: string, live: Set<RiskKind>): SeasonRisk[] {
  const city = cityFor(place);
  if (!city) return [];
  const month = Number(date.slice(5, 7));
  const today = Date.parse(date);
  return entries
    .filter((e) => e.city === city && live.has(e.risk) && e.months.includes(month) && isOfficial(e.url) && today - Date.parse(e.checked) <= MAX_AGE_DAYS * 86400_000)
    .sort((a, b) => ORDER.indexOf(a.risk) - ORDER.indexOf(b.risk))
    .slice(0, MAX_SHOWN);
}

/** Identifies what the user dismissed, so a different season's risks still appear. */
export const seasonKey = (risks: SeasonRisk[]) => risks.map((r) => `${r.city}:${r.risk}:${r.months.join(".")}`).join("|");
