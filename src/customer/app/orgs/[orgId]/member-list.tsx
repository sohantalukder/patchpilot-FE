"use client";

import type { Role } from "@patchpilot/api/customer";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { EmptyState, Section, Loading } from "@patchpilot/ui/page";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { LoadError } from "@patchpilot/ui/load-error";
import { useState } from "react";

import { api } from "../../api";
import { listStyle } from "../../list-styles";
import { useEndSessionOnUnauthenticated, useMe } from "../../session";
import { MemberRow, memberCols } from "./member-row";
import { orgKeys } from "./queries";

/** Members per page; the API allows up to 200. */
const pageSize = 50;

/** Everyone in the organization by name, searchable; each row offers only the actions the caller's role allows. */
export function MemberList({ orgId, myRole }: { orgId: string; myRole: Role }) {
  const me = useMe();
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim());
  const pages = usePageTokens(JSON.stringify([query]));
  const members = useQuery({
    queryKey: [...orgKeys.members(orgId), query, pages.token],
    queryFn: () => api.organizations.listMembers({ organizationId: orgId, pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  useEndSessionOnUnauthenticated(members.error);

  let body;
  if (members.isPending) {
    body = (
      <Loading label="Loading members…" shape="rows" />
    );
  } else if (members.isError) {
    body = <LoadError what="the members" onRetry={() => void members.refetch()} retrying={members.isFetching} />;
  } else if (members.data.members.length === 0) {
    body = query ? <EmptyState title="Nothing matches.">Try part of a name or email address.</EmptyState> : <EmptyState title="No members." />;
  } else {
    body = (
      <div aria-busy={members.isFetching}>
        <div className={listStyle.frame}>
          <div aria-hidden className={`${listStyle.head} ${memberCols}`}>
            <span>Member</span>
            <span>Role</span>
            <span className="text-right">Actions</span>
          </div>
          <ul aria-label="Members">
            {members.data.members.map((member) => (
              <MemberRow key={member.id} orgId={orgId} member={member} myRole={myRole} isMe={member.identityId === me?.identityId} />
            ))}
          </ul>
        </div>
        <Pager page={pages.page} nextToken={members.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={members.isFetching} />
      </div>
    );
  }

  return (
    <Section id="members" title="Current members" description="Roles decide what each person can do. The API enforces them." action={<SearchField label="Search by name or email" value={search} onChange={setSearch} />}>
      <div>
        {body}
      </div>
    </Section>
  );
}
