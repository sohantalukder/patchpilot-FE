import { Role } from "@patchpilot/api/customer";

const labels: Record<Role, string> = {
  [Role.UNSPECIFIED]: "Unknown role",
  [Role.OWNER]: "Owner",
  [Role.ADMIN]: "Admin",
  [Role.DEVELOPER]: "Developer",
  [Role.RELEASE_MANAGER]: "Release manager",
  [Role.APPROVER]: "Approver",
  [Role.QA]: "QA",
  [Role.VIEWER]: "Viewer",
  [Role.BILLING]: "Billing",
};

/** Display name for an organization role; unknown values from a newer API read as "Unknown role". */
export function roleLabel(role: Role): string {
  return labels[role] ?? labels[Role.UNSPECIFIED];
}
