import { json, rateLimited } from "@/lib/server/guard";
import { deleteRecord, recordId, storeConfigured } from "@/lib/server/store";

/** "Turn off and delete my data": removes the record. Knowing the subscription endpoint is the proof of ownership. */
export async function POST(req: Request) {
  if (!storeConfigured()) return json({ error: "Alerts are not available" }, 503);
  if (rateLimited(req, 20)) return json({ error: "Too many requests" }, 429);
  let endpoint: unknown;
  try {
    endpoint = (await req.json())?.endpoint;
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  if (typeof endpoint !== "string" || endpoint.length > 1000) return json({ error: "Invalid subscription" }, 400);
  await deleteRecord(recordId(endpoint));
  return json({ ok: true });
}
