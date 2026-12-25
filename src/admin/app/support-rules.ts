import { StaffRole } from "@patchpilot/api/admin";

/** Staff who ask organizations for support access (ADR-0020); the API decides, this only picks what to show. */
export function canUseSupport(roles: StaffRole[]): boolean {
  return roles.includes(StaffRole.SUPPORT);
}

const labels: Record<string, string> = { requested: "Waiting for the owner", active: "Active", expired: "Ended", declined: "Declined", revoked: "Revoked" };

/** A grant status in words. */
export function grantStatusLabel(status: string): string {
  return labels[status] ?? status;
}
