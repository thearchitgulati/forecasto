import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({
  allRecords: vi.fn(),
  bump: vi.fn(),
  commandCount: vi.fn(() => 0),
  deleteRecord: vi.fn(),
  isPaused: vi.fn(async () => false),
  markSent: vi.fn(),
  setPaused: vi.fn(),
  storeConfigured: vi.fn(() => true),
}));
const sendPush = vi.hoisted(() => vi.fn());
const alerts = vi.hoisted(() => ({ tripsDue: vi.fn(), buildAlert: vi.fn(() => ({ title: "t" })), isStale: vi.fn((): boolean => false) }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/store", () => store);
vi.mock("@/lib/server/push", () => ({ sendPush }));
vi.mock("@/lib/server/openmeteo", () => ({ fetchWeather: vi.fn(async () => ({ utcOffsetSeconds: 0 })) }));
vi.mock("@/lib/alerts", () => alerts);

import { GET } from "./route";
import { fetchWeather } from "@/lib/server/openmeteo";

const CRON = "c".repeat(64);
const ADMIN = "a".repeat(64);
const call = (secret: string, query = "") => GET(new Request(`https://x.test/api/push/run${query}`, { headers: { authorization: `Bearer ${secret}` } }));

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", CRON);
  vi.stubEnv("ADMIN_SECRET", ADMIN);
  store.allRecords.mockResolvedValue([{ id: "1", sub: {}, place: { lat: 1, lon: 2 }, offset: 0, sent: {} }]);
  alerts.tripsDue.mockReturnValue([{ trip: "leave", date: "2026-12-26" }]);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("scheduler endpoint", () => {
  it("does not let the timer's secret pause or resume alerts", async () => {
    expect((await call(CRON, "?pause=1")).status).toBe(401);
    expect((await call(CRON, "?pause=0")).status).toBe(401);
    expect(store.setPaused).not.toHaveBeenCalled();
  });
  it("lets only the admin secret pause", async () => {
    expect((await call(ADMIN, "?pause=1")).status).toBe(200);
    expect(store.setPaused).toHaveBeenCalledWith(true);
    expect((await call(ADMIN)).status).toBe(401);
  });
  it("cannot be paused at all while no admin secret is set", async () => {
    vi.stubEnv("ADMIN_SECRET", "");
    expect((await call("", "?pause=1")).status).toBe(401);
  });
  it("deletes a stale record instead of alerting it", async () => {
    alerts.isStale.mockReturnValue(true);
    await call(CRON);
    expect(store.deleteRecord).toHaveBeenCalledWith("1");
    expect(sendPush).not.toHaveBeenCalled();
    alerts.isStale.mockReturnValue(false);
  });
  it("fetches Work's forecast for the trip home only", async () => {
    sendPush.mockResolvedValue("sent");
    const record = { id: "1", sub: {}, place: { lat: 10, lon: 20 }, work: { lat: 30, lon: 40 }, offset: 0, sent: {} };
    store.allRecords.mockResolvedValue([record]);
    await call(CRON);
    expect(fetchWeather).not.toHaveBeenCalledWith(30, 40);
    alerts.tripsDue.mockReturnValue([{ trip: "ret", date: "2026-12-26" }]);
    await call(CRON);
    expect(fetchWeather).toHaveBeenCalledWith(30, 40);
  });
  it("answers 200 when the send works and 502 when it fails", async () => {
    sendPush.mockResolvedValue("sent");
    expect((await call(CRON)).status).toBe(200);
    expect(store.bump).toHaveBeenCalledWith("sent", 1);
    sendPush.mockResolvedValue("failed");
    const res = await call(CRON);
    expect(res.status).toBe(502);
    expect((await res.json()).failed).toBe(1);
  });
});
