import "server-only";
import { timingSafeEqual } from "node:crypto";

/** True when the request carries `Authorization: Bearer <secret>`. An unset or short secret lets nobody in. */
export function hasSecret(req: Request, secret: string | undefined): boolean {
  if (!secret || secret.length < 16) return false;
  const a = Buffer.from(req.headers.get("authorization") ?? "");
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}
