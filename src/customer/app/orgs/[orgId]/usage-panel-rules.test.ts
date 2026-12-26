import { describe, expect, it } from "vitest";

import { monthToDate, projection, runningTotal } from "./usage-panel-rules";

const dec10 = new Date("2026-12-10T15:00:00Z");

describe("usage panel rules", () => {
  it("lists the month so far and adds activations up day by day", () => {
    const days = monthToDate(dec10);
    expect(days).toHaveLength(10);
    expect(days[0]).toBe("2026-12-01");
    expect(runningTotal([{ day: "2026-12-02", activations: 5n }, { day: "2026-12-04", activations: 3n }] as never, days.slice(0, 4))).toEqual([0, 5, 5, 8]);
  });

  it("estimates the month at today's pace and when the limit would be passed", () => {
    expect(projection(1000, 5000, dec10)).toEqual({ total: 3100 });
    expect(projection(2000, 5000, dec10)).toEqual({ total: 6200, passesOn: "2026-12-25" });
    expect(projection(6000, 5000, dec10)).toEqual({ total: 18600 });
    expect(projection(100, 5000, new Date("2026-12-02T10:00:00Z"))).toBeUndefined();
    expect(projection(0, 5000, dec10)).toBeUndefined();
  });
});
