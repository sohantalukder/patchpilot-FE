import { StaffRole } from "@patchpilot/api/admin";

const labels: Record<StaffRole, string> = {
  [StaffRole.UNSPECIFIED]: "Unknown role",
  [StaffRole.SUPPORT]: "Support",
  [StaffRole.BILLING]: "Billing",
  [StaffRole.OPERATIONS]: "Operations",
  [StaffRole.SECURITY]: "Security",
  [StaffRole.STAFF_ADMIN]: "Staff admin",
};

/** Every grantable staff role, in display order. */
export const staffRoles = [StaffRole.SUPPORT, StaffRole.BILLING, StaffRole.OPERATIONS, StaffRole.SECURITY, StaffRole.STAFF_ADMIN];

/** Display name for a staff role; values from a newer API read as "Unknown role". */
export function staffRoleLabel(role: StaffRole): string {
  return labels[role] ?? labels[StaffRole.UNSPECIFIED];
}
