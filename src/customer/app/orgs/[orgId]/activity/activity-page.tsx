"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { LoadError } from "@patchpilot/ui/load-error";
import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { api } from "../../../api";
import { formatTimestamp } from "../../../dates";
import { canManage } from "../../../permissions";
import { DataTable, Td, Th, Tr } from "../apps/[appId]/data-table";
import { OrgPage } from "../org-page";
import { orgKeys } from "../queries";
import { actionLabel } from "./activity-rules";

/** The organization's audit log, for owners and admins: who did what and whether it worked, newest first. */
export function ActivityPage({ orgId }: { orgId: string }) {
  return (
    <OrgPage orgId={orgId}>
      {(org) => (
        <div className="space-y-8">
          <PageHeader title="Activity" description={`Everything members, API tokens and PatchPilot did in ${org.name}, including refused attempts, newest first.`} />
          {canManage(org.myRole) ? <Events orgId={orgId} /> : <EmptyState title="Only owners and admins see the activity log." />}
        </div>
      )}
    </OrgPage>
  );
}

/** Events per page; the API allows up to 200. */
const pageSize = 50;

function Events({ orgId }: { orgId: string }) {
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim());
  const pages = usePageTokens();
  const { reset } = pages;
  useEffect(reset, [query, reset]);
  const events = useQuery({
    queryKey: [...orgKeys.activity(orgId), query, pages.token],
    queryFn: () => api.organizations.listAuditEvents({ organizationId: orgId, pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  return (
    <Section id="events" title="Log">
      <div className="space-y-3">
        <SearchField label="Search by who or what" value={search} onChange={setSearch} />
        {events.isError ? (
          <LoadError what="activity" onRetry={() => void events.refetch()} retrying={events.isFetching} />
        ) : events.isPending ? (
          <Loading label="Loading activity…" shape="rows" />
        ) : events.data.events.length === 0 ? (
          query ? <EmptyState title="Nothing matches.">Try part of a name, or words like “deployment” or “token”.</EmptyState> : <EmptyState title="No activity yet." />
        ) : (
          <div aria-busy={events.isFetching}>
            <DataTable
              head={
                <>
                  <Th>When</Th>
                  <Th>Who</Th>
                  <Th>What</Th>
                  <Th>Outcome</Th>
                </>
              }
            >
              {events.data.events.map((e) => {
                const when = formatTimestamp(e.occurTime);
                return (
                  <Tr key={e.id}>
                    <Td className="whitespace-nowrap">{when ? <time dateTime={when.iso}>{when.text}</time> : "—"}</Td>
                    <Td>{e.actorName || "—"}</Td>
                    <Td>{actionLabel(e.action)}</Td>
                    <Td>
                      <Badge variant={e.outcome === "success" ? "success" : e.outcome === "denied" ? "warning" : "secondary"}>
                        {e.outcome === "success" ? "Done" : e.outcome === "denied" ? "Refused" : "Failed"}
                      </Badge>
                    </Td>
                  </Tr>
                );
              })}
            </DataTable>
            <Pager page={pages.page} nextToken={events.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={events.isFetching} />
          </div>
        )}
      </div>
    </Section>
  );
}
