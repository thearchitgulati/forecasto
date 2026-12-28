import { describe, expect, it, vi } from "vitest";
import { rateLimited } from "./guard";

vi.mock("server-only", () => ({}));

const req = (path: string, ip = "9.9.9.9") => new Request(`http://x${path}`, { headers: { "x-forwarded-for": ip } });

describe("rate limit", () => {
  it("does not let ordinary use block turning alerts off", () => {
    for (let i = 0; i < 100; i++) rateLimited(req("/api/events"), 120);
    expect(rateLimited(req("/api/push/unsubscribe"), 20)).toBe(false);
    expect(rateLimited(req("/api/push/test"), 5)).toBe(false);
  });
  it("still limits each route", () => {
    const results = Array.from({ length: 6 }, () => rateLimited(req("/api/push/test", "8.8.8.8"), 5));
    expect(results).toEqual([false, false, false, false, false, true]);
  });
});
