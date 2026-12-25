import { StaffRole } from "@patchpilot/api/admin";
import { describe, expect, it } from "vitest";

import { canChangeFinance, canReadFinance, money, priceCents, usd, wholeNumber } from "./finance-rules";

describe("finance rules", () => {
  it("mirrors the API's finance roles", () => {
    expect(canReadFinance([StaffRole.STAFF_ADMIN])).toBe(true);
    expect(canChangeFinance([StaffRole.STAFF_ADMIN])).toBe(false);
    expect(canChangeFinance([StaffRole.BILLING])).toBe(true);
    expect(canReadFinance([StaffRole.SUPPORT, StaffRole.OPERATIONS])).toBe(false);
  });

  it("formats amounts", () => {
    expect(usd(2900n)).toBe("$29.00");
    expect(money(1500, "JPY")).toBe("¥1,500");
  });

  it("parses form numbers", () => {
    expect(wholeNumber("100,000", 0, 1_000_000)).toEqual({ value: 100000 });
    expect(wholeNumber("1.5", 0, 10)).toHaveProperty("error");
    expect(wholeNumber("0", 1, 10)).toHaveProperty("error");
    expect(priceCents("$29.50")).toEqual({ value: 2950 });
    expect(priceCents("29.555")).toHaveProperty("error");
  });
});
