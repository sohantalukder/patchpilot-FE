"use client";

import type { Role } from "@patchpilot/api/customer";
import { useQuery } from "@tanstack/react-query";
import { Section, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";

import { listStyle } from "../../list-styles";
import { useEndSessionOnUnauthenticated, useMe } from "../../session";
import { MemberRow, memberCols } from "./member-row";
import { listMembers, orgKeys } from "./queries";

/** Everyone in the organization; each row offers only the actions the caller's role allows. */
export function MemberList({ orgId, myRole }: { orgId: string; myRole: Role }) {
  const me = useMe();
  const members = useQuery({ queryKey: orgKeys.members(orgId), queryFn: () => listMembers(orgId) });
  useEndSessionOnUnauthenticated(members.error);

  let body;
  if (members.isPending) {
    body = (
      <Loading label="Loading members…" shape="rows" />
    );
  } else if (members.isError) {
    body = <LoadError what="the members" onRetry={() => void members.refetch()} retrying={members.isFetching} />;
  } else {
    body = (
      <div className={listStyle.frame}>
        <div aria-hidden className={`${listStyle.head} ${memberCols}`}>
          <span>Member</span>
          <span>Role</span>
          <span className="text-right">Actions</span>
        </div>
        <ul aria-label="Members">
          {members.data.map((member) => (
            <MemberRow key={member.id} orgId={orgId} member={member} myRole={myRole} isMe={member.identityId === me?.identityId} />
          ))}
        </ul>
      </div>
    );
  }

  return (
    <Section id="members" title="Current members" description="Roles decide what each person can do. The API enforces them.">
      {body}
    </Section>
  );
}
