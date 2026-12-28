// Prints what the daily totals say: do people stay, do alerts stay on, and where are we wrong?
// Usage: node scripts/report.mjs [days]
// The key comes from ADMIN_SECRET, or from .env.admin.local (not committed).
// Only totals are read; nothing is about any one person.

import { readFileSync } from "node:fs";

const site = process.env.SITE ?? "https://forecasto-three.vercel.app";
const fromFile = () => {
  try {
    return readFileSync(new URL("../.env.admin.local", import.meta.url), "utf8").match(/^ADMIN_SECRET=(.*)$/m)?.[1].trim().replace(/^"|"$/g, "");
  } catch {
    return undefined;
  }
};
const secret = process.env.ADMIN_SECRET || fromFile();
if (!secret) {
  console.error("Set ADMIN_SECRET, or put it in .env.admin.local.");
  process.exit(1);
}
const days = Number(process.argv[2]) || 28;
const res = await fetch(`${site}/api/push/stats?days=${days}`, { headers: { Authorization: `Bearer ${secret}` } });
if (!res.ok) {
  console.error(`The server said ${res.status}.`);
  process.exit(1);
}
const { days: rows } = await res.json(); // newest first
const sum = (key, from = 0, to = rows.length) => rows.slice(from, to).reduce((n, r) => n + (r.counts[key] ?? 0), 0);
const starting = (prefix) =>
  [...new Set(rows.flatMap((r) => Object.keys(r.counts)).filter((k) => k.startsWith(prefix)))].map((k) => [k.slice(prefix.length), sum(k)]).sort((a, b) => b[1] - a[1]);
const share = (a, b) => (b ? `${Math.round((a / b) * 100)}% (${a} of ${b})` : "not enough data yet");
const list = (pairs) => pairs.map(([k, n]) => `${k} ${n}`).join(", ") || "none";
const opens = ["new", "days_1_6", "days_7_13", "days_14_up", "before"].reduce((n, b) => n + sum(`opened_${b}`), 0);

console.log(`Forecasto, last ${rows.length} days (UTC)\n`);
console.log(`Daily users, average:        ${opens ? (opens / rows.filter((r) => Object.keys(r.counts).some((k) => k.startsWith("opened_"))).length).toFixed(1) : "not counted yet"}`);
console.log(`New people:                  ${sum("opened_new")}`);
// People who started early enough to have had two weeks, against those counted as still here.
console.log(`Still here after two weeks:  ${share(sum("kept_14"), sum("opened_new", 14))}`);
console.log(`Opens with alerts on:        ${share(sum("opened_alerts_on"), opens)}`);
console.log(`Alerts turned on / off:      ${sum("enabled")} / ${sum("disabled")}`);
console.log(`Alerts sent / opened:        ${sum("sent")} / ${sum("opened")}`);
console.log(`Alerts rated useful:         ${share(sum("rated_useful"), sum("rated_useful") + sum("rated_not_useful"))}`);
console.log(`Caught out, by kind:         ${list(starting("missed_").filter(([k]) => k !== "when_quiet"))}`);
console.log(`  of which we said nothing:  ${sum("missed_when_quiet")}`);
console.log(`Advice marked unhelpful:     ${list(starting("advice_no:"))}`);
console.log(`Plans added:                 ${list(starting("plan_added_"))}`);
