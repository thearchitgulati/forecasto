import { describe, expect, it } from "vitest";
import { countFor } from "./stats";

describe("daily totals", () => {
  it("counts alert actions", () => {
    expect(countFor("alerts_enabled")).toBe("enabled");
    expect(countFor("alert_rated", "useful")).toBe("rated_useful");
    expect(countFor("alert_rated", "not_useful")).toBe("rated_not_useful");
    expect(countFor("alerts_permission", "denied")).toBe("permission_denied");
  });
  it("ignores everything else, including unknown values", () => {
    expect(countFor("app_open")).toBeNull();
    expect(countFor("alerts_permission", "granted")).toBeNull();
    expect(countFor("alert_rated", "hello")).toBeNull();
  });
});
