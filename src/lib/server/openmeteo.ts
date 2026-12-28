import "server-only";
import type { Weather, Hour, Day, Place } from "../types";

const FORECAST = "https://api.open-meteo.com/v1/forecast";
const AIR = "https://air-quality-api.open-meteo.com/v1/air-quality";
const GEO = "https://geocoding-api.open-meteo.com/v1/search";
const REVERSE = "https://nominatim.openstreetmap.org/reverse";
const TIMEOUT_MS = 8000;
const USER_AGENT = "Forecasto/0.1 (weather web app)";

async function getJson(url: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
  if (!res.ok) throw new Error(`Upstream ${res.status}`);
  return res.json();
}

type Num = number | null;
type ForecastResponse = {
  timezone: string;
  utc_offset_seconds: number;
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    weather_code: number;
    wind_speed_10m: number;
    wind_gusts_10m: number;
    is_day: number;
  };
  hourly: {
    time: string[];
    temperature_2m: Num[];
    apparent_temperature: Num[];
    precipitation_probability: Num[];
    precipitation: Num[];
    weather_code: Num[];
    wind_gusts_10m: Num[];
    uv_index: Num[];
    visibility: Num[];
    is_day: Num[];
  };
  daily: {
    time: string[];
    weather_code: Num[];
    temperature_2m_max: Num[];
    temperature_2m_min: Num[];
    precipitation_probability_max: Num[];
    sunrise: string[];
    sunset: string[];
    uv_index_max: Num[];
  };
};

type AirResponse = { hourly: { time: string[]; us_aqi: Num[] } };

function isForecast(x: unknown): x is ForecastResponse {
  const f = x as ForecastResponse;
  return (
    !!f &&
    typeof f.timezone === "string" &&
    typeof f.utc_offset_seconds === "number" &&
    !!f.current &&
    Array.isArray(f.hourly?.time) &&
    f.hourly.time.length > 0 &&
    Array.isArray(f.daily?.time)
  );
}

export async function fetchWeather(lat: number, lon: number): Promise<Weather> {
  const q = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current:
      "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_gusts_10m,is_day",
    hourly:
      "temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_gusts_10m,uv_index,visibility,is_day",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max",
    timezone: "auto",
    forecast_days: "10",
    past_days: "7", // the past week shows what stands out, and last night whether there may be ice
  });
  const aq = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    hourly: "us_aqi",
    timezone: "auto",
    forecast_days: "3",
    past_days: "7",
  });

  const [fRes, aRes] = await Promise.allSettled([getJson(`${FORECAST}?${q}`), getJson(`${AIR}?${aq}`)]);
  if (fRes.status !== "fulfilled" || !isForecast(fRes.value)) throw new Error("Weather service error");
  const f = fRes.value;

  const aqiByTime = new Map<string, number>();
  if (aRes.status === "fulfilled") {
    const a = aRes.value as AirResponse;
    a?.hourly?.time?.forEach((t, i) => {
      const v = a.hourly.us_aqi?.[i];
      if (typeof v === "number") aqiByTime.set(t, v);
    });
  }
  const aqiAvailable = aqiByTime.size > 0;
  const n = (v: Num, d = 0) => (typeof v === "number" ? v : d);

  const hourly: Hour[] = f.hourly.time.map((time, i) => ({
    time,
    temp: n(f.hourly.temperature_2m[i]),
    feels: n(f.hourly.apparent_temperature[i], n(f.hourly.temperature_2m[i])),
    pop: n(f.hourly.precipitation_probability[i]),
    precip: n(f.hourly.precipitation[i]),
    code: n(f.hourly.weather_code[i]),
    gust: n(f.hourly.wind_gusts_10m[i]),
    uv: n(f.hourly.uv_index[i]),
    visibility: f.hourly.visibility[i] ?? null, // never assume it is clear
    isDay: n(f.hourly.is_day[i], 1) === 1,
    aqi: aqiByTime.get(time) ?? null,
  }));

  const daily: Day[] = f.daily.time.map((date, i) => ({
    date,
    code: n(f.daily.weather_code[i]),
    max: n(f.daily.temperature_2m_max[i]),
    min: n(f.daily.temperature_2m_min[i]),
    pop: n(f.daily.precipitation_probability_max[i]),
    sunrise: f.daily.sunrise[i],
    sunset: f.daily.sunset[i],
    uvMax: n(f.daily.uv_index_max[i]),
  })).filter((d) => d.date >= f.current.time.slice(0, 10)); // daily starts today

  const hourKey = f.current.time.slice(0, 13) + ":00";
  const nowHour = hourly.find((h) => h.time === hourKey);

  return {
    timezone: f.timezone,
    utcOffsetSeconds: f.utc_offset_seconds,
    current: {
      time: f.current.time,
      temp: f.current.temperature_2m,
      feels: f.current.apparent_temperature,
      humidity: f.current.relative_humidity_2m,
      code: f.current.weather_code,
      wind: f.current.wind_speed_10m,
      gust: f.current.wind_gusts_10m,
      isDay: f.current.is_day === 1,
      aqi: nowHour?.aqi ?? null,
      uv: nowHour?.uv ?? null,
    },
    hourly,
    daily,
    aqiAvailable,
    fetchedAt: Date.now(),
  };
}

type GeoResponse = {
  results?: {
    name: string;
    admin1?: string;
    country?: string;
    country_code?: string;
    latitude: number;
    longitude: number;
  }[];
};

const round2 = (v: number) => Math.round(v * 100) / 100;

export async function searchPlaces(query: string): Promise<Place[]> {
  const q = new URLSearchParams({ name: query, count: "8", language: "en", format: "json" });
  const data = (await getJson(`${GEO}?${q}`)) as GeoResponse;
  return (data.results ?? [])
    .filter((r) => r.country_code)
    .map((r) => ({
      name: r.name,
      admin: r.admin1,
      country: r.country ?? r.country_code!.toUpperCase(),
      countryCode: r.country_code!.toUpperCase(),
      lat: round2(r.latitude),
      lon: round2(r.longitude),
    }));
}

type ReverseResponse = {
  address?: {
    city?: string;
    town?: string;
    village?: string;
    suburb?: string;
    county?: string;
    state?: string;
    country?: string;
    country_code?: string;
  };
};

export async function reversePlace(lat: number, lon: number): Promise<Place | null> {
  const q = new URLSearchParams({ lat: String(lat), lon: String(lon), format: "jsonv2", zoom: "10", "accept-language": "en" });
  const data = (await getJson(`${REVERSE}?${q}`, { headers: { "User-Agent": USER_AGENT } })) as ReverseResponse;
  const a = data.address;
  if (!a?.country_code) return null;
  return {
    name: a.city ?? a.town ?? a.village ?? a.suburb ?? a.county ?? a.state ?? "Your location",
    admin: a.state,
    country: a.country ?? a.country_code.toUpperCase(),
    countryCode: a.country_code.toUpperCase(),
    lat,
    lon,
  };
}
