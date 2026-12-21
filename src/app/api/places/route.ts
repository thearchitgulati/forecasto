import { searchPlaces } from "@/lib/server/openmeteo";
import { cached, json, rateLimited } from "@/lib/server/guard";

export async function GET(req: Request) {
  if (rateLimited(req, 120)) return json({ error: "Too many requests" }, 429);
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2 || q.length > 60) return json({ results: [] });
  try {
    const results = await cached("places", q.toLowerCase(), 24 * 3600_000, () => searchPlaces(q));
    return json({ results }, 200, 3600);
  } catch {
    console.error("places route: upstream failure");
    return json({ error: "Search unavailable" }, 502);
  }
}
