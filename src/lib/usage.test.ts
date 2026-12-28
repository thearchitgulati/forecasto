import { describe, expect, it } from "vitest";
import { countDay } from "./usage";

describe("who is still here", () => {
  it("counts a new person once a day", () => {
    const first = countDay(null, "2026-12-01", false)!;
    expect(first.band).toBe("new");
    expect(countDay(first.usage, "2026-12-01", true)).toBeNull();
    expect(countDay(first.usage, "2026-12-03", true)!.band).toBe("days_1_6");
  });
  it("counts someone as kept only once, after two weeks", () => {
    const start = countDay(null, "2026-12-01", false)!.usage;
    const later = countDay(start, "2026-12-16", true)!;
    expect(later).toMatchObject({ band: "days_14_up", kept: true });
    expect(countDay(later.usage, "2026-12-17", true)!.kept).toBe(false);
  });
  it("does not call earlier users new", () => {
    const old = countDay(null, "2026-12-01", true)!;
    expect(old.band).toBe("before");
    expect(countDay(old.usage, "2026-12-20", true)).toMatchObject({ band: "before", kept: false });
  });
});
