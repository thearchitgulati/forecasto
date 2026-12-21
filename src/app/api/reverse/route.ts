import { reversePlace } from "@/lib/server/openmeteo";
import { cached, json, parseCoord, rateLimited } from "@/lib/server/guard";

export async function GET(req: Request) {
  if (rateLimited(req, 20)) return json({ error: "Too many requests" }, 429);
  const url = new URL(req.url);
  const lat = parseCoord(url.searchParams.get("lat"), 90);
  const lon = parseCoord(url.searchParams.get("lon"), 180);
  if (lat === null || lon === null) return json({ error: "Invalid coordinates" }, 400);
  try {
    const place = await cached("reverse", `${lat},${lon}`, 24 * 3600_000, () => reversePlace(lat, lon));
    if (!place) return json({ error: "Not found" }, 404);
    return json({ place }, 200, 86400);
  } catch {
    console.error("reverse route: upstream failure");
    return json({ error: "Lookup unavailable" }, 502);
  }
}
