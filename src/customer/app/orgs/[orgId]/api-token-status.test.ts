import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { describe, expect, it } from "vitest";

import { apiTokenStatus } from "./api-token-status";

const now = new Date("2026-12-24T12:00:00Z");
const ts = (iso: string) => timestampFromDate(new Date(iso));

describe("apiTokenStatus", () => {
  it("is active before expiry", () => {
    expect(apiTokenStatus({ expireTime: ts("2026-12-25T00:00:00Z") }, now)).toBe("active");
  });

  it("is expired at or after expiry", () => {
    expect(apiTokenStatus({ expireTime: ts("2026-12-24T12:00:00Z") }, now)).toBe("expired");
  });

  it("revocation wins over expiry", () => {
    expect(apiTokenStatus({ expireTime: ts("2026-12-01T00:00:00Z"), revokeTime: ts("2026-11-01T00:00:00Z") }, now)).toBe("revoked");
  });
});
