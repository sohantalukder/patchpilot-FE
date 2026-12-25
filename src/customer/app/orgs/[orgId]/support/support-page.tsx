"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import Link from "next/link";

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

function Tickets({ orgId }: { orgId: string }) {
  const tickets = useQuery({ queryKey: orgKeys.tickets(orgId), queryFn: async () => (await api.tickets.listTickets({ organizationId: orgId })).tickets });
  return (
    <Section id="tickets" title="Tickets">
      {tickets.isError ? (
        <LoadError what="tickets" onRetry={() => void tickets.refetch()} retrying={tickets.isFetching} />
      ) : tickets.isPending ? (
        <Loading label="Loading tickets…" shape="rows" />
      ) : tickets.data.length === 0 ? (
        <EmptyState title="No tickets yet.">Open one when something isn&apos;t working or you have a question.</EmptyState>
      ) : (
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
          {tickets.data.map((t) => {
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
      )}
    </Section>
  );
}
