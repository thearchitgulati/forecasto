import { hasSecret } from "@/lib/server/auth";
import { json } from "@/lib/server/guard";
import { readStats, storeConfigured } from "@/lib/server/store";

/** Daily alert totals, newest first. For the team only: needs ADMIN_SECRET. `?days=` up to 90, default 14. */
export async function GET(req: Request) {
  if (!hasSecret(req, process.env.ADMIN_SECRET)) return json({ error: "Unauthorised" }, 401);
  if (!storeConfigured()) return json({ error: "Alerts are not available" }, 503);
  const asked = Number(new URL(req.url).searchParams.get("days"));
  const days = Number.isInteger(asked) && asked > 0 ? Math.min(asked, 90) : 14;
  return json({ timezone: "UTC", days: await readStats(days) });
}
