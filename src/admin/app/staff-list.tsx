"use client";

import { Loading, panelClass } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";

import { api } from "./api";
import { useEndSessionOnUnauthenticated, useMe } from "./session";
import { staffKey } from "./staff-query";
import { StaffRow, staffGrid } from "./staff-row";

/** Staff identities and their roles. Staff admins grant and revoke roles for others, never themselves. */
export function StaffList() {
  const me = useMe();
  const staff = useQuery({ queryKey: staffKey, queryFn: async () => (await api.staff.listStaff({})).staff });
  useEndSessionOnUnauthenticated(staff.error);

  if (staff.isPending) return <Loading label="Loading staff…" shape="rows" />;
  if (staff.isError) return <LoadError what="the staff list" onRetry={() => void staff.refetch()} retrying={staff.isFetching} />;
  return (
    <div className={`overflow-hidden ${panelClass}`}>
      <div aria-hidden className={`hidden border-b bg-muted/50 px-4 py-2.5 text-xs font-medium text-muted-foreground md:grid ${staffGrid}`}>
        <span>Staff member</span>
        <span>Last sign-in</span>
        <span>Roles</span>
        <span>Grant a role</span>
      </div>
      <ul aria-label="Staff" className="divide-y">
        {staff.data.map((member) => (
          <StaffRow key={member.identityId} member={member} isMe={member.identityId === me?.identityId} />
        ))}
      </ul>
    </div>
  );
}
