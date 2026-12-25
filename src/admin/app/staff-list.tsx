"use client";

import { Table, TableBody, TableHead, TableHeader, TableRow } from "@patchpilot/ui/components/table";
import { Section, panelClass, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";

import { api } from "./api";
import { useEndSessionOnUnauthenticated, useMe } from "./session";
import { staffKey } from "./staff-query";
import { StaffRow } from "./staff-row";

/** Staff identities and their roles. Staff admins grant and revoke roles for others, never themselves. */
export function StaffList() {
  const me = useMe();
  const staff = useQuery({ queryKey: staffKey, queryFn: async () => (await api.staff.listStaff({})).staff });
  useEndSessionOnUnauthenticated(staff.error);

  let body;
  if (staff.isPending) {
    body = (
      <Loading label="Loading staff…" shape="rows" />
    );
  } else if (staff.isError) {
    body = <LoadError what="the staff list" onRetry={() => void staff.refetch()} retrying={staff.isFetching} />;
  } else {
    body = (
      <div className={`overflow-hidden ${panelClass}`}>
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="h-10 px-4 text-xs font-medium text-muted-foreground">Staff member</TableHead>
              <TableHead className="h-10 px-4 text-xs font-medium text-muted-foreground">Last sign-in</TableHead>
              <TableHead className="h-10 px-4 text-xs font-medium text-muted-foreground">Roles</TableHead>
              <TableHead className="h-10 px-4 text-xs font-medium text-muted-foreground">Grant a role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {staff.data.map((member) => (
              <StaffRow key={member.identityId} member={member} isMe={member.identityId === me?.identityId} />
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <Section
      id="staff"
      title="Staff"
      description="People appear here after their first staff sign-in. Every change is audited, and changing roles needs a sign-in from the last 10 minutes."
    >
      {body}
    </Section>
  );
}
