import { describe, expect, it } from "vitest";

import { bucketsOf, datasetOf, formatValue, periodsOf } from "./explore-fields";

describe("explore fields", () => {
  it("formats durations, rates and counts", () => {
    expect(formatValue("p95", 143.4)).toBe("143 ms");
    expect(formatValue("max", 30010)).toBe("30.0 s");
    expect(formatValue("crash_free", 99.25)).toBe("99.3%");
    expect(formatValue("count", 12345)).toBe("12,345");
    expect(formatValue("p95", 1840.456, "metrics")).toBe("1,840.46");
    expect(formatValue("count", 3, "metrics")).toBe("3");
  });

  it("lists each period's buckets, hours from the first day's midnight to now", () => {
    const now = new Date("2027-01-01T06:30:00Z");
    expect(bucketsOf(3, "day", now)).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
    const hours = bucketsOf(2, "hour", now);
    expect(hours[0]).toBe("2026-12-31T00:00");
    expect(hours.at(-1)).toBe("2027-01-01T06:00");
    expect(hours).toHaveLength(31);
  });

  it("offers periods within what each dataset keeps, and falls back to errors", () => {
    expect(periodsOf(datasetOf("sessions"))).toEqual([1, 7, 8]);
    expect(periodsOf(datasetOf("spans"))).toEqual([1, 7, 14, 30, 90]);
    expect(datasetOf("metrics").id).toBe("metrics");
    expect(datasetOf("profiles").id).toBe("errors");
  });
});
