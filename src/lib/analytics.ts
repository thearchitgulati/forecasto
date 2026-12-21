"use client";
import { store } from "./storage";

type Props = Record<string, string | number>;

/** Anonymous event: a random browser ID plus non-personal properties only. */
export function track(event: string, props: Props = {}) {
  try {
    const body = JSON.stringify({ event, id: store.anonId(), props });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
    else fetch("/api/events", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true });
  } catch {
    /* analytics must never break the app */
  }
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
