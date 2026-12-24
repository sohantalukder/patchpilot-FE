import { describe, expect, it } from "vitest";

import { parsePercent, percentLabel } from "./deployment-rules";

describe("parsePercent", () => {
  it("reads percentages as basis points", () => {
    expect(parsePercent("5")).toEqual({ bp: 500 });
    expect(parsePercent(" 0.5 ")).toEqual({ bp: 50 });
    expect(parsePercent("0.01")).toEqual({ bp: 1 });
    expect(parsePercent("100")).toEqual({ bp: 10000 });
  });
  it("refuses anything else", () => {
    for (const bad of ["", "0", "0.001", "100.01", "-1", "abc", "12.345", "1e2"]) {
      expect(parsePercent(bad)).toHaveProperty("error");
    }
  });
  it("labels basis points", () => {
    expect(percentLabel(250)).toBe("2.5%");
    expect(percentLabel(10000)).toBe("100%");
  });
});
