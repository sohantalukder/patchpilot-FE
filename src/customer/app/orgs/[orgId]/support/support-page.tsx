"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { api } from "../../../api";
import { formatDateTime } from "../../../dates";
import { canManage } from "../../../permissions";
import { routes } from "../../../routes";
import { DataTable, Td, Th, Tr } from "../apps/[appId]/data-table";
import { OrgPage } from "../org-page";
import { orgKeys } from "../queries";
import { statusLabel, statusVariant } from "./ticket-rules";

/** Support tickets (ADR-0023): yours, or all of the organization's for owners and admins, newest activity first. */
export function SupportPage({ orgId }: { orgId: string }) {
  return (
    <OrgPage orgId={orgId}>
      {(org) => (
        <div className="space-y-8">
          <PageHeader
            title="Support"
            description={
              canManage(org.myRole)
                ? `Questions and problems ${org.name} has raised with PatchPilot support. Support sees only what you put in a ticket.`
                : "The tickets you opened with PatchPilot support. Support sees only what you put in a ticket."
            }
            actions={
              <Link href={routes.newTicket(orgId)} className={buttonClass.primary}>
                <Plus aria-hidden />
                New ticket
              </Link>
            }
          />
          <Tickets orgId={orgId} />
        </div>
      )}
    </OrgPage>
  );
}

/** Tickets per page; the API allows up to 200. */
const pageSize = 50;

function Tickets({ orgId }: { orgId: string }) {
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim());
  const pages = usePageTokens(JSON.stringify([query]));
  const tickets = useQuery({
    queryKey: [...orgKeys.tickets(orgId), query, pages.token],
    queryFn: () => api.tickets.listTickets({ organizationId: orgId, pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  return (
    <Section id="tickets" title="Tickets" action={<SearchField label="Search tickets" value={search} onChange={setSearch} />}>
      <div>
        {tickets.isError ? (
          <LoadError what="tickets" onRetry={() => void tickets.refetch()} retrying={tickets.isFetching} />
        ) : tickets.isPending ? (
          <Loading label="Loading tickets…" shape="rows" />
        ) : tickets.data.tickets.length === 0 ? (
          query ? (
            <EmptyState title="Nothing matches.">Try part of the subject, a ticket number, or who opened it.</EmptyState>
          ) : (
            <EmptyState title="No tickets yet.">Open one when something isn&apos;t working or you have a question.</EmptyState>
          )
        ) : (
          <div aria-busy={tickets.isFetching}>
            <DataTable
              head={
                <>
                  <Th>Ticket</Th>
                  <Th>Status</Th>
                  <Th>Opened by</Th>
                  <Th>Updated</Th>
                </>
              }
            >
              {tickets.data.tickets.map((t) => {
                const updated = formatDateTime(t.updateTime);
                return (
                  <Tr key={t.number}>
                    <Td>
                      <Link href={routes.ticket(orgId, t.number)} className="font-medium hover:underline">
                        <span className="text-muted-foreground tabular-nums">#{t.number}</span> {t.subject}
                      </Link>
                      {t.unread ? (
                        <Badge variant="warning" className="ml-2">
                          {t.unread} new {t.unread === 1 ? "reply" : "replies"}
                        </Badge>
                      ) : null}
                    </Td>
                    <Td>
                      <Badge variant={statusVariant(t.status)}>{statusLabel[t.status] ?? t.status}</Badge>
                    </Td>
                    <Td>{t.createdByName}</Td>
                    <Td className="whitespace-nowrap">{updated ? <time dateTime={updated.iso}>{updated.text}</time> : "—"}</Td>
                  </Tr>
                );
              })}
            </DataTable>
            <Pager page={pages.page} nextToken={tickets.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={tickets.isFetching} />
          </div>
        )}
      </div>
    </Section>
  );
}
