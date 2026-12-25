"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { SelectField } from "@patchpilot/ui/select-field";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { api } from "./api";
import { formatDateTime } from "./finance-dates";
import { FinanceTable, Td, Th, Tr } from "./finance-table";
import { useMe } from "./session";
import { canUseSupport } from "./support-rules";
import { assigneeFilters, statusFilters, ticketStatusLabel, ticketStatusVariant, ticketsKey } from "./ticket-rules";

/** The support inbox (ADR-0023): customers' tickets across organizations, filtered by status and assignee. Support staff only. */
export function TicketsPage() {
  const roles = useMe()?.roles ?? [];
  return (
    <div className="space-y-10">
      <PageHeader title="Tickets" description="What customers asked support. A ticket shows only what the customer wrote; anything else in their organization needs their consent." />
      {canUseSupport(roles) ? <Inbox /> : <EmptyState title="Support staff only.">Ask a staff admin for the support role if your work needs it.</EmptyState>}
    </div>
  );
}

function Inbox() {
  const [status, setStatus] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const tickets = useQuery({
    queryKey: ticketsKey(status, assignee),
    queryFn: () => api.tickets.listTickets({ status: status === "all" ? "" : status, assignee: assignee === "all" ? "" : assignee }),
  });
  return (
    <Section id="inbox" title="Inbox">
      <div className="mb-4 flex flex-wrap gap-4">
        <SelectField label="Status" value={status} onValueChange={setStatus} options={statusFilters} className="w-52" />
        <SelectField label="Assignee" value={assignee} onValueChange={setAssignee} options={assigneeFilters} className="w-52" />
      </div>
      {tickets.isError ? (
        <LoadError what="tickets" onRetry={() => void tickets.refetch()} retrying={tickets.isFetching} />
      ) : tickets.isPending ? (
        <Loading label="Loading tickets…" shape="rows" />
      ) : tickets.data.tickets.length === 0 ? (
        <EmptyState title="No tickets match." />
      ) : (
        <FinanceTable
          head={
            <>
              <Th>Ticket</Th>
              <Th>Organization</Th>
              <Th>Status</Th>
              <Th>Assignee</Th>
              <Th>Updated</Th>
            </>
          }
        >
          {tickets.data.tickets.map((t) => (
            <Tr key={t.id}>
              <Td>
                <Link href={`/tickets/${encodeURIComponent(t.id)}`} className="font-medium hover:underline">
                  <span className="text-muted-foreground tabular-nums">#{t.number}</span> {t.subject}
                </Link>
              </Td>
              <Td>{t.organizationName}</Td>
              <Td>
                <Badge variant={ticketStatusVariant(t.status)}>{ticketStatusLabel[t.status] ?? t.status}</Badge>
              </Td>
              <Td>{t.assigneeName || <span className="text-muted-foreground">Nobody</span>}</Td>
              <Td className="whitespace-nowrap">{formatDateTime(t.updateTime)}</Td>
            </Tr>
          ))}
        </FinanceTable>
      )}
    </Section>
  );
}
