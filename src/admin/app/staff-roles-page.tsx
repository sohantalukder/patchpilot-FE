"use client";

import { StaffRole } from "@patchpilot/api/admin";
import { EmptyState, PageHeader } from "@patchpilot/ui/page";

import { useMe } from "./session";
import { StaffList } from "./staff-list";

/** Staff role management. Staff admins only; the API refuses everyone else, so others get an explanation instead of a request. */
export function StaffRolesPage() {
  const me = useMe();
  const admin = me?.roles.includes(StaffRole.STAFF_ADMIN) ?? false;
  return (
    <div className="space-y-8">
      <PageHeader
        title="Staff roles"
        description="People appear here after their first staff sign-in. Every change is audited, and changing roles needs a sign-in from the last 10 minutes."
      />
      {admin ? (
        <StaffList />
      ) : (
        <EmptyState title="Staff admins only.">Only a staff admin can see and change staff roles.</EmptyState>
      )}
    </div>
  );
}
