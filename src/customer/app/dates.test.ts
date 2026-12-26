import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { describe, expect, it } from "vitest";

import { formatRelative } from "./dates";

const now = Date.parse("2026-12-26T12:00:00Z");
const at = (iso: string) => formatRelative(timestampFromDate(new Date(iso)), now)?.text;

describe("formatRelative", () => {
  it("picks the largest whole unit, past and future", () => {
    expect(at("2026-12-26T11:59:40Z")).toBe("this minute");
    expect(at("2026-12-26T11:55:00Z")).toBe("5 minutes ago");
    expect(at("2026-12-26T09:00:00Z")).toBe("3 hours ago");
    expect(at("2027-01-01T12:00:00Z")).toBe("in 6 days");
    expect(formatRelative(undefined)).toBeUndefined();
  });
});
