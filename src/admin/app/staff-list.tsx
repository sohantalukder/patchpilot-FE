"use client";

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
      <p role="status" className="text-muted-foreground">
        Loading staff…
      </p>
    );
  } else if (staff.isError) {
    body = <LoadError what="the staff list" onRetry={() => void staff.refetch()} retrying={staff.isFetching} />;
  } else {
    body = (
      <ul className="divide-y divide-border rounded-lg border border-border bg-card">
        {staff.data.map((member) => (
          <StaffRow key={member.identityId} member={member} isMe={member.identityId === me?.identityId} />
        ))}
      </ul>
    );
  }

  return (
    <section aria-labelledby="staff-heading">
      <h2 id="staff-heading" className="font-heading text-lg font-semibold">
        Staff
      </h2>
      <p className="mt-1 max-w-prose text-sm leading-6 text-muted-foreground">
        People appear here after their first staff sign-in. Every change is audited, and changing roles needs a sign-in from the last 10 minutes.
      </p>
      <div className="mt-4">{body}</div>
    </section>
  );
}
