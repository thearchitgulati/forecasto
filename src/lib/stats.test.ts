import { describe, expect, it } from "vitest";
import { countFor, countsFor } from "./stats";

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

describe("advice ratings", () => {
  it("counts yes and no per scenario", () => {
    expect(countFor("advice_rated", "yes", "R1")).toBe("advice_yes:R1");
    expect(countFor("activity_added", undefined, "dog")).toBe("activity_added_dog");
    expect(countFor("activity_added", undefined, "swim")).toBeNull();
    expect(countFor("advice_rated", "no", "C3")).toBe("advice_no:C3");
  });
  it("refuses anything that is not a scenario id", () => {
    expect(countFor("advice_rated", "yes", "R1; DEL subs")).toBeNull();
    expect(countFor("advice_rated", "maybe", "R1")).toBeNull();
  });
});

describe("staying and missing", () => {
  it("counts the day, alerts and what was missed", () => {
    expect(countsFor("day_active", "new", "alerts_on")).toEqual(["opened_new", "opened_alerts_on"]);
    expect(countsFor("missed", "quiet", "rain")).toEqual(["missed_rain", "missed_when_quiet"]);
    expect(countsFor("kept")).toEqual(["kept_14"]);
  });
  it("refuses unknown values", () => {
    expect(countsFor("day_active", "forever")).toEqual([]);
    expect(countsFor("missed", "quiet", "aliens")).toEqual([]);
  });
});
