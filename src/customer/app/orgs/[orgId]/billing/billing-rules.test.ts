import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { describe, expect, it } from "vitest";

import { meter, monthLabel, moneyLabel, priceLabel, quotaNotice, statusLabel } from "./billing-rules";

describe("billing rules", () => {
  it("formats prices and invoice totals", () => {
    expect(priceLabel(0)).toBe("Free");
    expect(priceLabel(2900)).toBe("$29");
    expect(priceLabel(2950)).toBe("$29.50");
    expect(moneyLabel(9900n, "USD")).toBe("$99.00");
    expect(moneyLabel(1500, "JPY")).toBe("¥1,500");
  });

  it("names months and statuses", () => {
    expect(monthLabel("2026-12")).toBe("December 2026");
    expect(monthLabel("bad")).toBe("bad");
    expect(statusLabel("past_due")).toBe("Payment failed");
    expect(statusLabel("new_status")).toBe("new_status");
  });

  it("caps the meter and flags going over", () => {
    expect(meter(2500, 5000)).toEqual({ percent: 50, over: false });
    expect(meter(5000, 5000)).toEqual({ percent: 100, over: false });
    expect(meter(5001, 5000)).toEqual({ percent: 100, over: true });
    expect(meter(0, 0)).toEqual({ percent: 0, over: false });
  });

  it("warns during the grace and stops after it", () => {
    const now = new Date("2026-12-20T00:00:00Z");
    const over = timestampFromDate(new Date("2026-12-15T00:00:00Z"));
    expect(quotaNotice(undefined, undefined, now)).toBeNull();
    expect(quotaNotice(over, timestampFromDate(new Date("2026-12-22T00:00:00Z")), now)?.tone).toBe("warning");
    expect(quotaNotice(over, timestampFromDate(new Date("2026-12-19T00:00:00Z")), now)?.tone).toBe("stopped");
  });
});
