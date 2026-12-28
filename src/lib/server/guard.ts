import "server-only";

// Small in-memory helpers for the API routes: a TTL cache and a per-visitor
// rate limit. Both live per server instance, which is enough for v1.

type Entry<T> = { value: T; expires: number };
const caches = new Map<string, Map<string, Entry<unknown>>>();

/** `maxAgeMs` lets one caller (a manual refresh) refuse an entry older than that, even if its ttl has not passed. */
export async function cached<T>(bucket: string, key: string, ttlMs: number, load: () => Promise<T>, maxAgeMs = Infinity): Promise<T> {
  let map = caches.get(bucket);
  if (!map) caches.set(bucket, (map = new Map()));
  const hit = map.get(key);
  if (hit && hit.expires > Date.now() && Date.now() - (hit.expires - ttlMs) < maxAgeMs) return hit.value as T;
  const value = await load();
  map.set(key, { value, expires: Date.now() + ttlMs });
  if (map.size > 5000) {
    const now = Date.now();
    for (const [k, e] of map) if (e.expires <= now) map.delete(k);
    if (map.size > 5000) map.clear();
  }
  return value;
}

const hits = new Map<string, { count: number; reset: number }>();

/**
 * Returns true when the visitor is over the limit. Each route counts on its own, so browsing can't use up
 * the allowance for turning alerts off. The IP is used only as a map key in memory and never logged.
 */
export function rateLimited(req: Request, limit = 60, windowMs = 60_000): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  const now = Date.now();
  const key = `${new URL(req.url).pathname} ${ip}`;
  const e = hits.get(key);
  if (!e || e.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    if (hits.size > 10000) hits.clear();
    return false;
  }
  e.count++;
  return e.count > limit;
}

export function parseCoord(v: string | null, max: number): number | null {
  if (v === null || v.trim() === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || Math.abs(n) > max) return null;
  return Math.round(n * 100) / 100;
}

export function json(data: unknown, status = 200, maxAge = 0): Response {
  return Response.json(data, {
    status,
    headers: maxAge ? { "Cache-Control": `public, max-age=${maxAge}, s-maxage=${maxAge}` } : { "Cache-Control": "no-store" },
  });
}
