import { fetchWeather } from "@/lib/server/openmeteo";
import { cached, json, parseCoord, rateLimited } from "@/lib/server/guard";

export async function GET(req: Request) {
  if (rateLimited(req)) return json({ error: "Too many requests" }, 429);
  const url = new URL(req.url);
  const lat = parseCoord(url.searchParams.get("lat"), 90);
  const lon = parseCoord(url.searchParams.get("lon"), 180);
  if (lat === null || lon === null) return json({ error: "Invalid coordinates" }, 400);
  try {
    // A manual refresh (fresh=1) skips browser and CDN caches and accepts server data up to a minute old.
    const fresh = url.searchParams.get("fresh") === "1";
    const data = await cached("weather", `${lat},${lon}`, 10 * 60_000, () => fetchWeather(lat, lon), fresh ? 60_000 : Infinity);
    return json(data, 200, fresh ? 0 : 300);
  } catch {
    console.error("weather route: upstream failure");
    return json({ error: "Weather service unavailable" }, 502);
  }
}
