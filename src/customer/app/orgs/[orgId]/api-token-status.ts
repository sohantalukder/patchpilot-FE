import { timestampDate } from "@bufbuild/protobuf/wkt";
import type { ApiToken } from "@patchpilot/api/customer";

export type ApiTokenStatus = "active" | "expired" | "revoked";

/** Whether a token still works at `now`. Revocation wins over expiry. */
export function apiTokenStatus(token: Pick<ApiToken, "revokeTime" | "expireTime">, now: Date): ApiTokenStatus {
  if (token.revokeTime) return "revoked";
  if (token.expireTime && timestampDate(token.expireTime) <= now) return "expired";
  return "active";
}
