import { describe, expect, it } from "vitest";

import { parseMinStarts } from "./guardrail-rules";

describe("parseMinStarts", () => {
  it("accepts 100 to 1,000,000, with or without separators", () => {
    expect(parseMinStarts("500")).toEqual({ value: 500 });
    expect(parseMinStarts(" 1,000,000 ")).toEqual({ value: 1_000_000 });
    expect(parseMinStarts("100")).toEqual({ value: 100 });
  });

  it("refuses small, huge and non-numeric samples", () => {
    expect(parseMinStarts("99")).toHaveProperty("error");
    expect(parseMinStarts("1000001")).toHaveProperty("error");
    expect(parseMinStarts("5.5")).toHaveProperty("error");
    expect(parseMinStarts("")).toHaveProperty("error");
  });
});
