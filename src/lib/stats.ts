// Daily alert totals: which actions are counted. Only numbers are kept, never who did what.

export const COUNTS = ["card_shown", "turn_on_tap", "permission_denied", "enabled", "disabled", "sent", "opened", "rated_useful", "rated_not_useful"] as const;
export type Count = (typeof COUNTS)[number];

/** The total an app event adds to, if any. */
export function countFor(event: string, result?: unknown): Count | null {
  switch (event) {
    case "alerts_card_shown":
      return "card_shown";
    case "alerts_turn_on_tap":
      return "turn_on_tap";
    case "alerts_permission":
      return result === "denied" ? "permission_denied" : null;
    case "alerts_enabled":
      return "enabled";
    case "alerts_disabled":
      return "disabled";
    case "alert_opened":
      return "opened";
    case "alert_rated":
      return result === "useful" ? "rated_useful" : result === "not_useful" ? "rated_not_useful" : null;
    default:
      return null;
  }
}
