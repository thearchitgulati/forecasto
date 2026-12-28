import { afterEach, describe, expect, it, vi } from "vitest";
import { turnOff } from "./push";

const unsubscribe = vi.fn(async () => true);
const browser = (status: number) => {
  unsubscribe.mockClear();
  const registration = { pushManager: { getSubscription: async () => ({ endpoint: "https://fcm.googleapis.com/x", unsubscribe }) } };
  vi.stubGlobal("navigator", { serviceWorker: { getRegistration: async () => registration } });
  vi.stubGlobal("fetch", async () => new Response(null, { status }));
};

describe("turning alerts off", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("unsubscribes once the server has deleted the record", async () => {
    browser(200);
    expect(await turnOff()).toBe(true);
    expect(unsubscribe).toHaveBeenCalled();
  });
  it("keeps the subscription and says so when the server refuses", async () => {
    browser(429);
    expect(await turnOff()).toBe(false);
    expect(unsubscribe).not.toHaveBeenCalled();
  });
});
