"use client";

import { StaffRole } from "@patchpilot/api/admin";
import { Badge } from "@patchpilot/ui/components/badge";
import { EmptyState, PageHeader } from "@patchpilot/ui/page";

import { useMe } from "./session";
import { StaffList } from "./staff-list";
import { staffRoleLabel } from "./staff-role-label";

/** Staff landing page: the caller's roles, and staff management for staff admins. */
export function StaffHome() {
  const me = useMe();
  const roles = me?.roles ?? [];
  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        description={
          roles.length > 0 ? (
            <span className="inline-flex flex-wrap items-center gap-1.5">
              Your roles:
              {roles.map((r) => (
                <Badge key={r} variant="warning">
                  {staffRoleLabel(r)}
                </Badge>
              ))}
            </span>
          ) : undefined
        }
      />
      {roles.length === 0 ? (
        <EmptyState title="Nothing to do here yet.">
          You have no staff roles yet, so there&apos;s nothing you can do here. Ask a staff admin to grant you the role your work needs.
        </EmptyState>
      ) : null}
      {roles.includes(StaffRole.STAFF_ADMIN) ? <StaffList /> : null}
    </div>
  );
}
