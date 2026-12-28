"use client";
// Browser-only storage. The place and units also go in small cookies (per the
// PRD) so the server can render the first screen later; everything personal
// stays in localStorage and is never sent anywhere.

import type { Place, Prefs, Units, Weather } from "./types";
import { DEFAULT_PREFS } from "./engine";
import type { Lead } from "./alerts";
import type { ActivityPrefs } from "./activities";
import type { Seen } from "./changes";
import type { Plan } from "./plans";
import type { Usage } from "./usage";

const K = {
  prefs: "fc.prefs",
  place: "fc.place",
  units: "fc.units",
  onboarded: "fc.onboarded",
  weather: "fc.weather",
  season: "fc.seasonHidden",
  work: "fc.work",
  workWeather: "fc.workWeather",
  workDismissed: "fc.workDismissed",
  rated: "fc.rated",
  activities: "fc.activities",
  activitiesDismissed: "fc.activitiesDismissed",
  installSnooze: "fc.installSnooze",
  anon: "fc.anon",
  lastOpen: "fc.lastOpen",
  alerts: "fc.alerts",
  cardSeen: "fc.alertsCardSeen",
  eveningSeen: "fc.eveningNoticeSeen",
  forecasts: "fc.seenForecasts",
  plans: "fc.plans",
  usage: "fc.usage",
};

export type AlertPrefs = {
  on: boolean;
  lead: Lead;
  evening: string; // when the message about tomorrow goes
  trips: { leave: boolean; ret: boolean };
  useName: boolean;
  snoozedUntil: number; // the opt-in card stays away until then
};

export const DEFAULT_ALERTS: AlertPrefs = { on: false, lead: 30, evening: "20:00", trips: { leave: true, ret: true }, useName: true, snoozedUntil: 0 };

const YEAR = 365 * 24 * 3600;

function read<T>(key: string): T | null {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage full or blocked: the app still works for this visit */
  }
}

function setCookie(name: string, value: string) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${YEAR}; Path=/; SameSite=Lax${secure}`;
}

export const store = {
  getPrefs: (): Prefs => ({ ...DEFAULT_PREFS, ...(read<Partial<Prefs>>(K.prefs) ?? {}) }),
  hasPrefs: () => read(K.prefs) !== null,
  setPrefs: (p: Prefs) => write(K.prefs, p),

  getPlace: () => read<Place>(K.place),
  setPlace: (p: Place) => {
    write(K.place, p);
    setCookie("place", JSON.stringify({ n: p.name, c: p.countryCode, la: p.lat, lo: p.lon }));
  },

  getUnits: () => read<Units>(K.units),
  setUnits: (u: Units) => {
    write(K.units, u);
    setCookie("units", `${u.temp}-${u.wind}`);
  },

  isOnboarded: () => read<boolean>(K.onboarded) === true,
  setOnboarded: () => write(K.onboarded, true),

  getWeather: (place: Place) => {
    const w = read<{ key: string; data: Weather }>(K.weather);
    return w && w.key === `${place.lat},${place.lon}` ? w.data : null;
  },
  setWeather: (place: Place, data: Weather) => write(K.weather, { key: `${place.lat},${place.lon}`, data }),

  /** A dismissed local-advice card stays away for a week. */
  isSeasonDismissed: (key: string) => Date.now() - (read<Record<string, number>>(K.season)?.[key] ?? 0) < 7 * 86400_000,
  dismissSeason: (key: string) => write(K.season, { ...read<Record<string, number>>(K.season), [key]: Date.now() }),
  getWork: () => read<Place>(K.work),
  setWork: (p: Place | null) => (p ? write(K.work, p) : [K.work, K.workWeather].forEach((k) => localStorage.removeItem(k))),
  getWorkWeather: (place: Place) => {
    const w = read<{ key: string; data: Weather }>(K.workWeather);
    return w && w.key === `${place.lat},${place.lon}` ? w.data : null;
  },
  setWorkWeather: (place: Place, data: Weather) => write(K.workWeather, { key: `${place.lat},${place.lon}`, data }),
  getWorkDismissed: () => read<boolean>(K.workDismissed) === true,
  dismissWork: () => write(K.workDismissed, true),

  getActivities: () => read<ActivityPrefs>(K.activities) ?? {},
  setActivities: (a: ActivityPrefs) => write(K.activities, a),
  getActivitiesDismissed: () => read<boolean>(K.activitiesDismissed) === true,
  dismissActivities: () => write(K.activitiesDismissed, true),

  /** Advice already rated, as "date:scenario". Only the latest few are kept. */
  getRated: () => read<string[]>(K.rated) ?? [],
  addRated: (key: string) => write(K.rated, [...(read<string[]>(K.rated) ?? []), key].slice(-20)),

  installSnoozedUntil: () => read<number>(K.installSnooze) ?? 0,
  snoozeInstall: (days = 7) => write(K.installSnooze, Date.now() + days * 86400_000),

  getCardSeen: () => read<boolean>(K.cardSeen) === true,
  setCardSeen: () => write(K.cardSeen, true),
  getEveningSeen: () => read<boolean>(K.eveningSeen) === true,
  setEveningSeen: () => write(K.eveningSeen, true),
  getAlerts: (): AlertPrefs => ({ ...DEFAULT_ALERTS, ...(read<Partial<AlertPrefs>>(K.alerts) ?? {}) }),
  setAlerts: (a: AlertPrefs) => write(K.alerts, a),

  anonId: (): string => {
    let id = read<string>(K.anon);
    if (!id) {
      const bytes = crypto.getRandomValues(new Uint8Array(10));
      id = Array.from(bytes, (b) => (b % 36).toString(36)).join("") + Date.now().toString(36).slice(-6);
      write(K.anon, id);
    }
    return id;
  },
  /** Returns true the first time it's called on a given day. */
  firstOpenToday: (): { first: boolean; returning: boolean } => {
    const today = new Date().toISOString().slice(0, 10);
    const last = read<string>(K.lastOpen);
    write(K.lastOpen, today);
    return { first: last !== today, returning: last !== null };
  },

  getUsage: () => read<Usage>(K.usage),
  setUsage: (u: Usage) => write(K.usage, u),

  getPlans: () => read<Plan[]>(K.plans) ?? [],
  setPlans: (p: Plan[]) => write(K.plans, p),

  /** What was on screen for a place on a date, to say what has changed. */
  getSeen: (key: string): Seen[] => read<Record<string, Seen[]>>(K.forecasts)?.[key] ?? [],
  setSeen: (key: string, history: Seen[], today: string) => {
    const all = Object.entries(read<Record<string, Seen[]>>(K.forecasts) ?? {}).filter(([k]) => k !== key && k.slice(-10) >= today);
    write(K.forecasts, Object.fromEntries([...all, [key, history]]));
  },

  reset: () => {
    Object.values(K).forEach((k) => localStorage.removeItem(k));
    ["place", "units"].forEach((c) => (document.cookie = `${c}=; Max-Age=0; Path=/`));
  },
};
