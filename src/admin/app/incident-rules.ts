import { StaffRole } from "@patchpilot/api/admin";

/** Staff who place incident holds (ADR-0021); the API decides, this only picks what to show. */
export function canHold(roles: StaffRole[]): boolean {
  return roles.includes(StaffRole.SECURITY) || roles.includes(StaffRole.OPERATIONS);
}

/** Staff who release holds. */
export function canRelease(roles: StaffRole[]): boolean {
  return roles.includes(StaffRole.SECURITY);
}

/** Staff who see holds. */
export function canReadHolds(roles: StaffRole[]): boolean {
  return canHold(roles) || roles.includes(StaffRole.STAFF_ADMIN);
}
