// Daily alert totals: which actions are counted. Only numbers are kept, never who did what.

export const COUNTS = ["card_shown", "turn_on_tap", "permission_denied", "enabled", "disabled", "sent", "opened", "rated_useful", "rated_not_useful", "advice_shown", "work_added", "work_removed", "activity_added_run", "activity_added_dog", "activity_added_cycle", "activity_dayoff_open", "plan_added_school", "plan_added_washing", "plan_added_other", "question_asked", "opened_new", "opened_days_1_6", "opened_days_7_13", "opened_days_14_up", "opened_before", "opened_alerts_on", "kept_14", "missed_rain", "missed_temperature", "missed_wind", "missed_air", "missed_other", "missed_when_quiet"] as const;
export type Count = (typeof COUNTS)[number] | `advice_${"yes" | "no"}:${string}`;

const BANDS = ["new", "days_1_6", "days_7_13", "days_14_up", "before"];
const MISSED = ["rain", "temperature", "wind", "air", "other"];

/** Every total an app event adds to. Some events add to more than one. */
export function countsFor(event: string, result?: unknown, id?: unknown): Count[] {
  if (event === "day_active") {
    if (typeof result !== "string" || !BANDS.includes(result)) return [];
    return [`opened_${result}` as Count, ...(id === "alerts_on" ? (["opened_alerts_on"] as const) : [])];
  }
  if (event === "kept") return ["kept_14"];
  if (event === "missed") {
    if (typeof id !== "string" || !MISSED.includes(id)) return [];
    return [`missed_${id}` as Count, ...(result === "quiet" ? (["missed_when_quiet"] as const) : [])];
  }
  const one = countFor(event, result, id);
  return one ? [one] : [];
}

/** The total an app event adds to, if any. */
export function countFor(event: string, result?: unknown, id?: unknown): Count | null {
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
    case "recommendation_shown":
      return "advice_shown";
    case "work_added":
      return "work_added";
    case "work_removed":
      return "work_removed";
    case "plan_added":
      return id === "school" || id === "washing" || id === "other" ? `plan_added_${id}` : null;
    case "activity_added":
      return id === "run" || id === "dog" || id === "cycle" ? `activity_added_${id}` : null;
    case "question_asked":
      return "question_asked";
    case "activity_dayoff_open":
      return "activity_dayoff_open";
    case "advice_rated":
      // One total per scenario, such as advice_no:R1, to show which advice is wrong.
      return (result === "yes" || result === "no") && typeof id === "string" && /^[A-Z]\d$/.test(id) ? `advice_${result}:${id}` : null;
    default:
      return null;
  }
}
