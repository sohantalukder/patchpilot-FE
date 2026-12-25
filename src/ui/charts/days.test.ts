import { describe, expect, it } from "vitest";

import { dayLabel, lastDays } from "./days";

describe("days", () => {
  it("lists the last days in UTC, oldest first, across a month end", () => {
    expect(lastDays(3, new Date("2027-01-01T01:00:00Z"))).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
  });

  it("labels a day without shifting it to local time", () => {
    expect(dayLabel("2026-12-24")).toBe("Dec 24");
  });
});
