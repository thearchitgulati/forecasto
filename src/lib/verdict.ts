import type { Hour } from "./types";
import { thresholdsFor } from "./regions";
import { fogLevel } from "./fog";

export type Verdict = { text: string; tone: "ok" | "rain" | "cold" | "hot" | "wind" | "fog" };

/** A one-word read of a trip hour, using the same local thresholds as the advice. */
export function verdict(h: Hour, country: string): Verdict {
  const t = thresholdsFor(country);
  const fog = fogLevel(h);
  if (fog === "dense") return { text: "Dense fog", tone: "fog" }; // the most dangerous, so it wins
  if (h.pop >= 40) return { text: h.code >= 71 && h.code <= 77 ? "Snow likely" : "Rain likely", tone: "rain" };
  if (fog) return { text: "Foggy", tone: "fog" };
  if (h.gust >= 50) return { text: "Gusty", tone: "wind" };
  if (t && h.feels <= t.carryJacket) return { text: "Cold", tone: "cold" };
  if (t && h.feels >= t.hotRide) return { text: "Hot", tone: "hot" };
  return { text: "Looks fine", tone: "ok" };
}
