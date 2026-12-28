"use client";
// Browser side of alerts: permission, push subscription, and keeping the server record in step with the app.

import type { Place, Prefs, Units } from "./types";
import { isStandalone } from "./analytics";
import type { AlertPrefs } from "./storage";
import type { Plan } from "./plans";

export type Availability = "unsupported" | "needs-install" | "denied" | "ready";

export function availability(): Availability {
  if (typeof window === "undefined") return "unsupported";
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  // On iPhone, push only exists once the app is on the home screen.
  if (!supported) return ios && !isStandalone() ? "needs-install" : "unsupported";
  return Notification.permission === "denied" ? "denied" : "ready";
}

export type SyncContext = { place: Place; work: Place | null; prefs: Prefs; plans: Plan[]; units: Units; h12: boolean; offset: number; alerts: AlertPrefs };

const toBytes = (b64: string) => {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

export async function serverKey(): Promise<string | null> {
  try {
    const j = (await (await fetch("/api/push/key")).json()) as { enabled?: boolean; key?: string };
    return j.enabled && j.key ? j.key : null;
  } catch {
    return null;
  }
}

async function registration() {
  return navigator.serviceWorker.getRegistration().then((r) => r ?? navigator.serviceWorker.ready);
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  try {
    return await (await registration()).pushManager.getSubscription();
  } catch {
    return null;
  }
}

/** Sends this device's alert record to the server: rounded place, schedule, modes, units and the name only if allowed. */
export async function syncAlerts(sub: PushSubscription, c: SyncContext): Promise<boolean> {
  const j = sub.toJSON();
  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sub: { endpoint: j.endpoint, keys: j.keys },
      place: { lat: c.place.lat, lon: c.place.lon, countryCode: c.place.countryCode },
      work: c.work ? { lat: c.work.lat, lon: c.work.lon, countryCode: c.work.countryCode } : null,
      offset: c.offset,
      prefs: { name: c.alerts.useName ? c.prefs.name : "", modes: c.prefs.modes, leave: c.prefs.leave, ret: c.prefs.ret, days: c.prefs.days, sensitive: c.prefs.sensitive ?? [] },
      plans: c.plans,
      units: c.units,
      h12: c.h12,
      lead: c.alerts.lead,
      evening: c.alerts.evening,
      trips: c.alerts.trips,
      useName: c.alerts.useName,
    }),
  });
  return res.ok;
}

export type TurnOn = "on" | "denied" | "unavailable" | "error";

export async function turnOn(c: SyncContext): Promise<TurnOn> {
  try {
    const key = await serverKey();
    if (!key) return "unavailable";
    if ((await Notification.requestPermission()) !== "granted") return "denied";
    const reg = await registration();
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(key) }));
    return (await syncAlerts(sub, c)) ? "on" : "error";
  } catch {
    return "error";
  }
}

/** Asks the server to send a test notification to this device. */
export async function sendTest(): Promise<"sent" | "expired" | "error"> {
  try {
    const sub = await currentSubscription();
    if (!sub) return "expired";
    const res = await fetch("/api/push/test", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
    return res.ok ? "sent" : res.status === 410 || res.status === 404 ? "expired" : "error";
  } catch {
    return "error";
  }
}

/**
 * Turn off and delete: removes the server record, then the browser's subscription. False when the server
 * did not confirm the delete; the subscription is then kept, so the person can try again.
 */
export async function turnOff(): Promise<boolean> {
  try {
    const sub = await currentSubscription();
    if (!sub) return true;
    const res = await fetch("/api/push/unsubscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }), keepalive: true });
    if (!res.ok) return false;
    await sub.unsubscribe().catch(() => {});
    return true;
  } catch {
    return false;
  }
}
