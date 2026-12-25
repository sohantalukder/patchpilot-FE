import type { SigningRoot } from "@patchpilot/api/customer";
import { timestampDate } from "@bufbuild/protobuf/wkt";

const day = 24 * 60 * 60 * 1000;

/** A key ID (64 hex characters) shortened to its first and last 8, enough to compare with `patchpilot keys show`. */
export function shortKeyId(id: string): string {
  return id.length > 20 ? `${id.slice(0, 8)}…${id.slice(-8)}` : id;
}

/** "current", "expiring" (within 30 days, the rotation reminder in the key guide), "expired" or "replaced" by a newer version. */
export type RootStatus = "current" | "expiring" | "expired" | "replaced";

export function rootStatus(root: SigningRoot, now = new Date()): RootStatus {
  if (!root.current) return "replaced";
  const expires = root.expireTime ? timestampDate(root.expireTime).getTime() : 0;
  if (expires <= now.getTime()) return "expired";
  return expires - now.getTime() <= 30 * day ? "expiring" : "current";
}

const roleLabels: Record<string, string> = { root: "Root", content: "Content", deployment: "Deployment" };

/** The roles a key holds, in words. */
export function roleLabel(roles: string[]): string {
  return roles.map((r) => roleLabels[r] ?? r).join(", ");
}
