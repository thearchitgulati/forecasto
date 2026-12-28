// How long this device has been using Forecasto, to learn whether people stay. Worked out on the
// device: the server only ever receives which band today falls in, and adds it to a total.

export type Usage = {
  /** First day, or null for people who were here before this was counted. */
  since: string | null;
  last: string; // last day counted
  kept: boolean; // already counted as still here after two weeks
};

export type Band = "new" | "days_1_6" | "days_7_13" | "days_14_up" | "before";

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400_000);

/** What today's open counts as, and what to remember. Null when today has been counted already. */
export function countDay(usage: Usage | null, today: string, openedBefore: boolean): { usage: Usage; band: Band; kept: boolean } | null {
  if (usage?.last === today) return null;
  const since = usage ? usage.since : openedBefore ? null : today;
  if (since === null) return { usage: { since, last: today, kept: false }, band: "before", kept: false };
  const age = days(since, today);
  const band: Band = !usage ? "new" : age < 7 ? "days_1_6" : age < 14 ? "days_7_13" : "days_14_up";
  // Still opening it in the third or fourth week.
  const kept = age >= 14 && age < 28 && !usage?.kept;
  return { usage: { since, last: today, kept: !!usage?.kept || kept }, band, kept };
}
