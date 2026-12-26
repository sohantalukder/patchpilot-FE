"use client";

import { EmptyState, Loading, panelClass } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { Pager } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "./api";
import { useEndSessionOnUnauthenticated, useMe } from "./session";
import { staffKey } from "./staff-query";
import { StaffRow, staffGrid } from "./staff-row";
import { pageSize, useSearchPages } from "./use-search-pages";

/** Staff identities and their roles. Staff admins grant and revoke roles for others, never themselves. */
export function StaffList() {
  const me = useMe();
  const { search, setSearch, query, pages } = useSearchPages();
  const staff = useQuery({
    queryKey: [...staffKey, query, pages.token],
    queryFn: () => api.staff.listStaff({ pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  useEndSessionOnUnauthenticated(staff.error);

  let body;
  if (staff.isPending) body = <Loading label="Loading staff…" shape="rows" />;
  else if (staff.isError) body = <LoadError what="the staff list" onRetry={() => void staff.refetch()} retrying={staff.isFetching} />;
  else if (staff.data.staff.length === 0) body = query ? <EmptyState title="Nothing matches.">Try part of a name or email.</EmptyState> : <EmptyState title="No staff yet." />;
  else
    body = (
      <div aria-busy={staff.isFetching}>
        <div className={`overflow-hidden ${panelClass}`}>
          <div aria-hidden className={`hidden border-b bg-muted/50 px-4 py-2.5 text-xs font-medium text-muted-foreground md:grid ${staffGrid}`}>
            <span>Staff member</span>
            <span>Last sign-in</span>
            <span>Roles</span>
            <span>Grant a role</span>
          </div>
          <ul aria-label="Staff" className="divide-y">
            {staff.data.staff.map((member) => (
              <StaffRow key={member.identityId} member={member} isMe={member.identityId === me?.identityId} />
            ))}
          </ul>
        </div>
        <Pager page={pages.page} nextToken={staff.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={staff.isFetching} />
      </div>
    );
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <SearchField label="Search by name or email" value={search} onChange={setSearch} />
      </div>
      {body}
    </div>
  );
}
