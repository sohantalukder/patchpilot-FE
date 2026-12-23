"use client";

import type { Role } from "@patchpilot/api/customer";
import { useQuery } from "@tanstack/react-query";
import { LoadError } from "@patchpilot/ui/load-error";

import { useEndSessionOnUnauthenticated, useMe } from "../../session";
import { MemberRow } from "./member-row";
import { listMembers, orgKeys } from "./queries";

/** Everyone in the organization; each row offers only the actions the caller's role allows. */
export function MemberList({ orgId, myRole }: { orgId: string; myRole: Role }) {
  const me = useMe();
  const members = useQuery({ queryKey: orgKeys.members(orgId), queryFn: () => listMembers(orgId) });
  useEndSessionOnUnauthenticated(members.error);

  let body;
  if (members.isPending) {
    body = (
      <p role="status" className="text-muted-foreground">
        Loading members…
      </p>
    );
  } else if (members.isError) {
    body = <LoadError what="the members" onRetry={() => void members.refetch()} retrying={members.isFetching} />;
  } else {
    body = (
      <ul className="divide-y divide-border rounded-lg border border-border bg-card">
        {members.data.map((member) => (
          <MemberRow key={member.id} orgId={orgId} member={member} myRole={myRole} isMe={member.identityId === me?.identityId} />
        ))}
      </ul>
    );
  }

  return (
    <section aria-labelledby="members-heading">
      <h2 id="members-heading" className="font-heading text-lg font-semibold">
        Members
      </h2>
      <div className="mt-4">{body}</div>
    </section>
  );
}
