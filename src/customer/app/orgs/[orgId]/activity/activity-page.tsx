"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";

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
          <PageHeader title="Activity" description={`Everything members, API tokens and PatchPilot did in ${org.name}, including refused attempts. The newest 200.`} />
          {canManage(org.myRole) ? <Events orgId={orgId} /> : <EmptyState title="Only owners and admins see the activity log." />}
        </div>
      )}
    </OrgPage>
  );
}

function Events({ orgId }: { orgId: string }) {
  const events = useQuery({
    queryKey: orgKeys.activity(orgId),
    queryFn: async () => (await api.organizations.listAuditEvents({ organizationId: orgId, pageSize: 200 })).events,
  });
  return (
    <Section id="events" title="Log">
      {events.isError ? (
        <LoadError what="activity" onRetry={() => void events.refetch()} retrying={events.isFetching} />
      ) : events.isPending ? (
        <Loading label="Loading activity…" shape="rows" />
      ) : events.data.length === 0 ? (
        <EmptyState title="No activity yet." />
      ) : (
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
          {events.data.map((e) => {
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
      )}
    </Section>
  );
}
