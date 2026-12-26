"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { Pager } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { SelectField } from "@patchpilot/ui/select-field";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { api } from "./api";
import { formatDateTime } from "./finance-dates";
import { FinanceTable, Td, Th, Tr } from "./finance-table";
import { useMe } from "./session";
import { canUseSupport } from "./support-rules";
import { assigneeFilters, statusFilters, ticketStatusLabel, ticketStatusVariant, ticketsKey } from "./ticket-rules";
import { pageSize, useSearchPages } from "./use-search-pages";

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
  const { search, setSearch, query, pages } = useSearchPages([status, assignee]);
  const tickets = useQuery({
    queryKey: [...ticketsKey(status, assignee), query, pages.token],
    queryFn: () =>
      api.tickets.listTickets({ status: status === "all" ? "" : status, assignee: assignee === "all" ? "" : assignee, pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  return (
    <Section
      id="inbox"
      title="Inbox"
      action={
        <>
          <SelectField label="Status" hideLabel value={status} onValueChange={setStatus} options={statusFilters} triggerClassName="h-8 w-40 text-[13px]" />
          <SelectField label="Assignee" hideLabel value={assignee} onValueChange={setAssignee} options={assigneeFilters} triggerClassName="h-8 w-40 text-[13px]" />
          <SearchField label="Search by subject, number, organization or who asked" value={search} onChange={setSearch} />
        </>
      }
    >
      {tickets.isError ? (
        <LoadError what="tickets" onRetry={() => void tickets.refetch()} retrying={tickets.isFetching} />
      ) : tickets.isPending ? (
        <Loading label="Loading tickets…" shape="rows" />
      ) : tickets.data.tickets.length === 0 ? (
        query ? <EmptyState title="Nothing matches.">Try part of a subject, a ticket number or an organization name.</EmptyState> : <EmptyState title="No tickets match." />
      ) : (
        <div aria-busy={tickets.isFetching}>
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
          <Pager page={pages.page} nextToken={tickets.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={tickets.isFetching} />
        </div>
      )}
    </Section>
  );
}
