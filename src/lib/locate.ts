"use client";
import type { Place } from "./types";

export type LocateError = "denied" | "unavailable";

/** Ask for the device location, then look up the city and country. Coordinates are rounded to ~1 km first. */
export function locate(): Promise<Place> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject("unavailable" as LocateError);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Math.round(pos.coords.latitude * 100) / 100;
        const lon = Math.round(pos.coords.longitude * 100) / 100;
        try {
          const res = await fetch(`/api/reverse?lat=${lat}&lon=${lon}`);
          if (!res.ok) throw new Error();
          const { place } = (await res.json()) as { place: Place };
          resolve(place);
        } catch {
          reject("unavailable" as LocateError);
        }
      },
      (err) => reject((err.code === err.PERMISSION_DENIED ? "denied" : "unavailable") as LocateError),
      { timeout: 10000, maximumAge: 10 * 60_000, enableHighAccuracy: false },
    );
  });
}
