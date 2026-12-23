"use client";

import { StaffRole } from "@patchpilot/api/admin";

import { useMe } from "./session";
import { StaffList } from "./staff-list";
import { staffRoleLabel } from "./staff-role-label";

/** Staff landing page: the caller's roles, and staff management for staff admins. */
export function StaffHome() {
  const me = useMe();
  const roles = me?.roles ?? [];
  return (
    <div className="space-y-8">
      <section aria-labelledby="my-roles-heading">
        <h1 id="my-roles-heading" className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
          Staff console
        </h1>
        {roles.length > 0 ? (
          <p className="mt-2 text-muted-foreground">
            Your roles: <span className="font-medium text-foreground">{roles.map(staffRoleLabel).join(", ")}</span>
          </p>
        ) : (
          <p className="mt-2 max-w-prose leading-7 text-muted-foreground">
            You have no staff roles yet, so there&apos;s nothing you can do here. Ask a staff admin to grant you the role your work needs.
          </p>
        )}
      </section>
      {roles.includes(StaffRole.STAFF_ADMIN) ? <StaffList /> : null}
    </div>
  );
}
