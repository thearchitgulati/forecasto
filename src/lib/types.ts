// Shared types. Times from the weather service are local to the place,
// written as "YYYY-MM-DDTHH:MM" with no offset (Open-Meteo timezone=auto).

export type Hour = {
  time: string;
  temp: number; // °C
  feels: number; // °C
  pop: number; // chance of precipitation, 0–100
  precip: number; // mm
  code: number; // WMO weather code
  gust: number; // km/h
  uv: number;
  visibility: number | null; // m; null when the forecast has no figure
  isDay: boolean;
  aqi: number | null; // US EPA scale, shown as "AQI"
};

export type Day = {
  date: string; // YYYY-MM-DD
  code: number;
  max: number;
  min: number;
  pop: number;
  sunrise: string;
  sunset: string;
  uvMax: number;
};

export type Current = {
  time: string;
  temp: number;
  feels: number;
  humidity: number;
  code: number;
  wind: number;
  gust: number;
  isDay: boolean;
  aqi: number | null;
  uv: number | null;
};

export type Weather = {
  timezone: string;
  utcOffsetSeconds: number;
  current: Current;
  hourly: Hour[];
  daily: Day[];
  aqiAvailable: boolean;
  fetchedAt: number; // ms since epoch
};

export type Place = {
  name: string;
  admin?: string;
  country: string;
  countryCode: string; // ISO 3166-1 alpha-2, upper case
  lat: number; // rounded to 2 decimals
  lon: number;
};

export type Mode = "car" | "transit" | "bike" | "walk";

export type Prefs = {
  name: string;
  modes: Mode[];
  leave: string; // "HH:MM"
  ret: string; // "HH:MM"
  days: number[]; // 0 = Sunday … 6 = Saturday
  /** False when the person doesn't travel at set times: no trips are shown or judged. */
  commute?: boolean;
  /** Weather the user finds harder: warnings start sooner for these. */
  sensitive?: Sensitivity[];
};

export type Sensitivity = "cold" | "heat" | "rain" | "air";

export type Units = { temp: "c" | "f"; wind: "kmh" | "mph" };

export type Priority = 0 | 1 | 2 | 3; // safety, change plan, carry/wear, comfort

export type Recommendation = {
  id: string; // scenario ID, such as R1
  priority: Priority;
  headline: string; // short statement for the hero
  emphasis: string; // the word in the headline drawn as outline
  detail: string; // the full sentence with numbers and times
  footer: { label: string; value: string };
};
