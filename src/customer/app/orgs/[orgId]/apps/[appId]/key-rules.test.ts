import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import type { SigningRoot } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { roleLabel, rootStatus, shortKeyId } from "./key-rules";

const now = new Date("2026-12-25T12:00:00Z");
const root = (current: boolean, expires: string) => ({ current, expireTime: timestampFromDate(new Date(expires)) }) as SigningRoot;

describe("key rules", () => {
  it("shortens a key ID to its ends", () => {
    expect(shortKeyId("a".repeat(8) + "0".repeat(48) + "b".repeat(8))).toBe("aaaaaaaa…bbbbbbbb");
    expect(shortKeyId("abc")).toBe("abc");
  });

  it("says whether a root is in use, about to expire, expired or replaced", () => {
    expect(rootStatus(root(true, "2027-12-25T00:00:00Z"), now)).toBe("current");
    expect(rootStatus(root(true, "2027-01-10T00:00:00Z"), now)).toBe("expiring");
    expect(rootStatus(root(true, "2026-12-01T00:00:00Z"), now)).toBe("expired");
    expect(rootStatus(root(false, "2027-12-25T00:00:00Z"), now)).toBe("replaced");
  });

  it("names roles in words", () => {
    expect(roleLabel(["content", "deployment"])).toBe("Content, Deployment");
  });
});
