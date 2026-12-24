import { json, rateLimited } from "@/lib/server/guard";
import { pushConfigured, sendPush } from "@/lib/server/push";
import { deleteRecord, getRecord, isPaused, recordId, storeConfigured } from "@/lib/server/store";

/** "Send me a test alert": a fixed message to a device that already has alerts on, so delivery can be checked on a fine day. */
export async function POST(req: Request) {
  if (!storeConfigured() || !pushConfigured()) return json({ error: "Alerts are not available" }, 503);
  if (rateLimited(req, 5)) return json({ error: "Too many requests" }, 429);
  let endpoint: unknown;
  try {
    endpoint = (await req.json())?.endpoint;
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  if (typeof endpoint !== "string" || endpoint.length > 1000) return json({ error: "Invalid subscription" }, 400);
  if (process.env.ALERTS_PAUSED === "1" || (await isPaused())) return json({ error: "Alerts are paused" }, 503);
  const record = await getRecord(recordId(endpoint));
  if (!record) return json({ error: "No alert record for this device" }, 404);
  const result = await sendPush(record.sub, {
    title: "Forecasto test alert",
    body: "Alerts are working on this device.",
    tag: "test",
    url: "/",
    trip: "leave",
    date: "",
  });
  if (result === "gone") {
    await deleteRecord(record.id);
    return json({ error: "This device's subscription has expired" }, 410);
  }
  return result === "sent" || result === "dry" ? json({ ok: true }) : json({ error: "Could not send" }, 502);
}
