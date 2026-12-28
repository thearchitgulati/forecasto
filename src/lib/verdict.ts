import type { Hour, Sensitivity } from "./types";
import { thresholdsFor } from "./regions";
import { fogLevel } from "./fog";
import { iceRisk, isSnow } from "./snow";

export type Verdict = { text: string; tone: "ok" | "rain" | "cold" | "hot" | "wind" | "fog" };

/**
 * A one-word read of a trip hour, using the same local thresholds as the advice.
 * `hours` is that place's whole forecast, needed to tell whether there may be ice.
 */
export function verdict(h: Hour, country: string, hours: Hour[] = [h], sensitive: Sensitivity[] = []): Verdict {
  const t = thresholdsFor(country, sensitive);
  const fog = fogLevel(h);
  const ice = iceRisk(h, hours);
  if (ice === "freezing-rain") return { text: "Freezing rain", tone: "cold" };
  if (fog === "dense") return { text: "Dense fog", tone: "fog" }; // the most dangerous, so it wins
  if (ice) return { text: "May be icy", tone: "cold" };
  if (isSnow(h)) return { text: "Snow", tone: "cold" };
  if (h.pop >= (t?.rainPossible ?? 40)) return { text: h.pop >= (t?.rainLikely ?? 70) ? "Rain likely" : "Rain possible", tone: "rain" };
  if (fog) return { text: "Foggy", tone: "fog" };
  if (h.gust >= 50) return { text: "Gusty", tone: "wind" };
  if (t && h.feels <= t.carryJacket) return { text: "Cold", tone: "cold" };
  if (t && h.feels >= t.hotRide) return { text: "Hot", tone: "hot" };
  return { text: "Looks fine", tone: "ok" };
}
