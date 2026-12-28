// What has changed since the person last looked, so a different message never arrives unexplained.
// Kept on the device; it only compares one live forecast with an earlier one.

/** What was on screen for one date at one moment. `rain` is the highest chance during the outing. */
export type Seen = { at: number; today: string; hour: number; kinds: string[]; rain: number };
/** `ahead` lists what is still to come, so something already over is never announced as expected. */
type Current = Seen & { ahead?: string[] };

const SETTLED = 3 * 3600_000; // an earlier look counts as "before" after this long
const ORDER = ["ice", "storm", "gale", "snow", "downpour", "heat", "freeze", "fog", "rain"];
const NAME: Record<string, string> = {
  ice: "ice", storm: "storms", gale: "strong winds", snow: "snow", downpour: "heavy rain", heat: "extreme heat", freeze: "bitter cold", fog: "fog", rain: "rain",
};
const BIG_SHIFT = 20; // rain has to move this much, so a chance hovering at the line isn't news

const earlier = (history: Seen[], now: number) => [...history].reverse().find((s) => s.at <= now - SETTLED);

/** "Changed since last night: rain now expected." Null when nothing worth saying has changed. */
export function changeNote(history: Seen[], current: Current): string | null {
  const before = earlier(history, current.at);
  if (!before) return null;
  const moved = (kind: string, a: Seen, b: Seen) => kind !== "rain" || Math.abs(a.rain - b.rain) >= BIG_SHIFT;
  const added = ORDER.find((k) => (current.ahead ?? current.kinds).includes(k) && current.kinds.includes(k) && !before.kinds.includes(k) && moved(k, current, before));
  const gone = ORDER.find((k) => before.kinds.includes(k) && !current.kinds.includes(k) && moved(k, current, before));
  if (!added && !gone) return null;
  const since = before.today === current.today ? "since earlier today" : before.hour >= 17 ? "since last night" : "since yesterday";
  return `Changed ${since}: ${NAME[(added ?? gone)!]} ${added ? "now expected" : "no longer expected"}.`;
}

/** The history with this look added, when it differs from the last one. */
export function remember(history: Seen[], look: Current): Seen[] {
  const current: Current = { ...look };
  delete current.ahead;
  const last = history[history.length - 1];
  const same = last && last.kinds.join() === current.kinds.join() && Math.abs(last.rain - current.rain) < BIG_SHIFT;
  if (same) return history;
  // Keep the newest settled look to compare against, and a few since.
  const base = earlier(history, current.at);
  const recent = history.filter((s) => s.at > current.at - SETTLED).slice(-3);
  return [...(base ? [base] : []), ...recent, current];
}
