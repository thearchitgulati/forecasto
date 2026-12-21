import type { Units } from "./types";

export function toTemp(c: number, units: Units): number {
  return Math.round(units.temp === "f" ? (c * 9) / 5 + 32 : c);
}

export function fmtTemp(c: number, units: Units, withUnit = false): string {
  const v = toTemp(c, units);
  return withUnit ? `${v}°${units.temp === "f" ? "F" : "C"}` : `${v}°`;
}

export function fmtWind(kmh: number, units: Units): string {
  return units.wind === "mph" ? `${Math.round(kmh * 0.621371)} mph` : `${Math.round(kmh)} km/h`;
}

/** Minutes since midnight from "HH:MM" or the time part of "YYYY-MM-DDTHH:MM". */
export function minutesOf(t: string): number {
  const hm = t.includes("T") ? t.split("T")[1] : t;
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + (m || 0);
}

/** Local wall-clock time as a sortable number: minutes since 1970 treating the local time as UTC. */
export function localStamp(t: string): number {
  const [d, hm = "00:00"] = t.split("T");
  const [y, mo, da] = d.split("-").map(Number);
  const [h, mi] = hm.split(":").map(Number);
  return Date.UTC(y, mo - 1, da, h, mi || 0) / 60000;
}

export function stampToLocal(stamp: number): string {
  return new Date(stamp * 60000).toISOString().slice(0, 16);
}

/** The place's current local time as a stamp, from its UTC offset. */
export function nowStamp(utcOffsetSeconds: number, now = Date.now()): number {
  return Math.floor((now + utcOffsetSeconds * 1000) / 60000);
}

export function fmtTime(t: string | number, h12: boolean, compact = false): string {
  const mins = typeof t === "number" ? t : minutesOf(t);
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  if (!h12) return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  const suffix = h < 12 ? "AM" : "PM";
  const hh = h % 12 === 0 ? 12 : h % 12;
  if (m === 0 && compact) return `${hh} ${suffix}`;
  return `${hh}:${String(m).padStart(2, "0")} ${suffix}`;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function dayOfWeek(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function fmtDay(date: string, today: string): string {
  if (date === today) return "Today";
  return DAYS[dayOfWeek(date)];
}

export function fmtDate(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}`;
}

/** US EPA AQI bands, written as what to do rather than what it means. */
export const AQI_BANDS = [
  { max: 50, name: "Good", short: "Good", color: "#3DBE6B", advice: "Clean air. A good day to walk, bike or run outside." },
  { max: 100, name: "Moderate", short: "Moderate", color: "#F2C230", advice: "Fine for most people. If you’re very sensitive to pollution, go easy outdoors." },
  { max: 150, name: "Unhealthy for sensitive groups", short: "Unhealthy for some", color: "#F2882B", advice: "Children, older adults and people with asthma or heart conditions should limit long or hard exercise outside." },
  { max: 200, name: "Unhealthy", short: "Unhealthy", color: "#E5484D", advice: "Everyone may feel it. Keep outdoor time short and pick the metro or car over a walk or ride." },
  { max: 300, name: "Very unhealthy", short: "Very unhealthy", color: "#9B4DCA", advice: "Health alert for everyone. Stay indoors when you can, and wear a well-fitted mask if you go out." },
  { max: 500, name: "Hazardous", short: "Hazardous", color: "#7E2A2A", advice: "Serious risk for everyone. Avoid going outside and keep windows closed." },
] as const;

export function aqiBand(aqi: number) {
  return AQI_BANDS.find((b) => aqi <= b.max) ?? AQI_BANDS[AQI_BANDS.length - 1];
}

export function aqiLabel(aqi: number): string {
  return aqiBand(aqi).short;
}

export function uvLabel(uv: number): string {
  if (uv < 3) return "Low";
  if (uv < 6) return "Moderate";
  if (uv < 8) return "High";
  if (uv < 11) return "Very high";
  return "Extreme";
}

/** Friendly age: "just now", "a few seconds ago", "a few minutes ago", "25 minutes ago", "2 hours ago"… */
export function ago(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 10) return "just now";
  if (s < 60) return "a few seconds ago";
  const m = Math.floor(s / 60);
  if (m < 2) return "a minute ago";
  if (m < 5) return "a few minutes ago";
  if (m < 60) return `${m} minutes ago`;
  const h = Math.floor(m / 60);
  if (h < 2) return "an hour ago";
  if (h < 24) return `${h} hours ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}
