"use client";

import { StaffRole } from "@patchpilot/api/admin";
import { Badge } from "@patchpilot/ui/components/badge";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";

import { api } from "./api";
import { formatDateTime } from "./finance-dates";
import { FinanceTable, Td, Th } from "./finance-table";
import { useMe } from "./session";

/** Staff who read the staff audit log; the API decides, this only picks what to show. */
export function canReadStaffAudit(roles: StaffRole[]): boolean {
  return roles.includes(StaffRole.STAFF_ADMIN) || roles.includes(StaffRole.SECURITY);
}

/** Every staff action, including refusals, newest first (P9.3). */
export function AuditPage() {
  const roles = useMe()?.roles ?? [];
  return (
    <div className="space-y-10">
      <PageHeader title="Audit log" description="Every staff action and refused attempt, newest 500 first. Customer-side effects are also in each organization's own log." />
      {canReadStaffAudit(roles) ? <Events /> : <EmptyState title="Staff admins and security only." />}
    </div>
  );
}

function Events() {
  const events = useQuery({ queryKey: ["audit", "staff"], queryFn: async () => (await api.audit.listStaffAudit({ pageSize: 500 })).events });
  return (
    <Section id="events" title="Events">
      {events.isError ? (
        <LoadError what="the audit log" onRetry={() => void events.refetch()} retrying={events.isFetching} />
      ) : events.isPending ? (
        <Loading label="Loading the audit log…" shape="rows" />
      ) : events.data.length === 0 ? (
        <EmptyState title="No staff actions yet." />
      ) : (
        <FinanceTable
          minWidth="52rem"
          head={
            <>
              <Th>When</Th>
              <Th>Who</Th>
              <Th>Action</Th>
              <Th>Outcome</Th>
              <Th>Target</Th>
            </>
          }
        >
          {events.data.map((e) => (
            <tr key={e.id} className="border-b last:border-0">
              <Td className="whitespace-nowrap">{formatDateTime(e.occurTime)}</Td>
              <Td>{e.actorName}</Td>
              <Td className="font-mono text-[13px]">{e.action}</Td>
              <Td>
                <Badge variant={e.outcome === "success" ? "success" : e.outcome === "denied" ? "warning" : "secondary"}>{e.outcome}</Badge>
              </Td>
              <Td className="font-mono text-[13px]">{e.targetType ? `${e.targetType} ${e.targetId}` : "—"}</Td>
            </tr>
          ))}
        </FinanceTable>
      )}
    </Section>
  );
}
