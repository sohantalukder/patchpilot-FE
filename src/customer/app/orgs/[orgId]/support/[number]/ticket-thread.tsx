"use client";

import { Role, type TicketAttachment, type TicketMessage } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { formatBytes } from "@patchpilot/ui/file-picker";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Download, Paperclip } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { actionErrorMessage } from "../../../../action-error";
import { api } from "../../../../api";
import { formatDateTime } from "../../../../dates";
import { routes } from "../../../../routes";
import { OrgPage } from "../../org-page";
import { orgKeys } from "../../queries";
import { GrantRow } from "../../settings/support-access";
import { statusLabel, statusVariant } from "../ticket-rules";
import { ReplyForm } from "./reply-form";

/** One ticket's thread: messages with their files, access requests made from it, a reply box and Resolve. */
export function TicketPage({ orgId, number }: { orgId: string; number: number }) {
  return <OrgPage orgId={orgId}>{(org) => <TicketThread orgId={orgId} number={number} isOwner={org.myRole === Role.OWNER} />}</OrgPage>;
}

export function TicketThread({ orgId, number, isOwner }: { orgId: string; number: number; isOwner: boolean }) {
  const client = useQueryClient();
  const ticket = useQuery({
    queryKey: orgKeys.ticket(orgId, number),
    queryFn: async () => (await api.tickets.getTicket({ organizationId: orgId, number })).ticket,
    // Files being checked settle within seconds; poll only while one is.
    refetchInterval: (q) => (q.state.data?.messages.some((m) => m.attachments.some((a) => a.state === "pending")) ? 2000 : false),
  });
  const refresh = () => {
    void client.invalidateQueries({ queryKey: orgKeys.ticket(orgId, number) });
    void client.invalidateQueries({ queryKey: orgKeys.tickets(orgId) });
  };
  const resolve = useMutation({ mutationFn: () => api.tickets.resolveTicket({ organizationId: orgId, number }), onSuccess: refresh });
  const back = (
    <Link href={routes.support(orgId)} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft aria-hidden className="size-4" />
      All tickets
    </Link>
  );

  if (ticket.isError) {
    return (
      <div className="space-y-4">
        {back}
        {rpcCode(ticket.error) === "not_found" ? (
          <EmptyState title={`Ticket #${number} not found.`}>It may not exist, or it was opened by someone else.</EmptyState>
        ) : (
          <LoadError what="this ticket" onRetry={() => void ticket.refetch()} retrying={ticket.isFetching} />
        )}
      </div>
    );
  }
  if (ticket.isPending || !ticket.data) return <Loading label="Loading ticket…" shape="rows" />;
  const t = ticket.data;
  const s = t.summary;
  const open = t.accessRequests.filter((g) => g.status === "requested" || g.status === "active");
  return (
    <div className="space-y-8">
      {back}
      <PageHeader
        title={
          <>
            <span className="text-muted-foreground tabular-nums">#{s?.number}</span> {s?.subject}
          </>
        }
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Badge variant={statusVariant(s?.status ?? "")}>{statusLabel[s?.status ?? ""] ?? s?.status}</Badge>
            Opened by {s?.createdByName}
          </span>
        }
        actions={
          s?.status !== "resolved" ? (
            <button type="button" className={buttonClass.secondary} disabled={resolve.isPending} onClick={() => resolve.mutate()}>
              Mark resolved
            </button>
          ) : null
        }
      />
      {resolve.error ? (
        <p role="alert" className="text-sm text-destructive">
          {actionErrorMessage(resolve.error)}
        </p>
      ) : null}
      {open.length ? (
        <Section id="access" title="Access requests" description="PatchPilot support asked for read-only access to help with this ticket. Only owners can allow it.">
          <ul className="divide-y rounded-md border">
            {open.map((g) => (
              <GrantRow key={g.id} orgId={orgId} grant={g} isOwner={isOwner} onDone={refresh} />
            ))}
          </ul>
        </Section>
      ) : null}
      <ol aria-label="Messages" className="space-y-4">
        {t.messages.map((m) => (
          <Message key={m.id} orgId={orgId} number={number} message={m} />
        ))}
      </ol>
      <Section id="reply" title="Reply">
        <ReplyForm orgId={orgId} number={number} resolved={s?.status === "resolved"} />
      </Section>
    </div>
  );
}

function Message({ orgId, number, message: m }: { orgId: string; number: number; message: TicketMessage }) {
  const when = formatDateTime(m.createTime);
  const staff = m.authorType === "staff";
  return (
    <li className={`rounded-lg border p-4 ${staff ? "border-brand/30 bg-brand/5" : "bg-card"}`}>
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">{m.authorName}</span>
        {staff ? <Badge variant="secondary">PatchPilot support</Badge> : null}
        {when ? (
          <time dateTime={when.iso} className="text-xs text-muted-foreground">
            {when.text}
          </time>
        ) : null}
      </p>
      <p className="mt-2 text-sm leading-6 break-words whitespace-pre-wrap">{m.body}</p>
      {m.attachments.length ? (
        <ul aria-label="Files" className="mt-3 space-y-1.5">
          {m.attachments.map((a) => (
            <Attachment key={a.id} orgId={orgId} number={number} attachment={a} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function Attachment({ orgId, number, attachment: a }: { orgId: string; number: number; attachment: TicketAttachment }) {
  const [error, setError] = useState<string>();
  const download = useMutation({
    mutationFn: () => api.tickets.getAttachmentLink({ organizationId: orgId, number, attachmentId: a.id }),
    onSuccess: (link) => window.location.assign(link.url),
    onError: (err) => setError(actionErrorMessage(err)),
  });
  return (
    <li className="flex flex-wrap items-center gap-2 text-sm">
      <Paperclip aria-hidden className="size-4 text-muted-foreground" />
      <span className="min-w-0 truncate">{a.fileName}</span>
      <span className="text-xs text-muted-foreground">{formatBytes(Number(a.sizeBytes))}</span>
      {a.state === "ready" ? (
        <button type="button" className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium underline-offset-4 hover:underline" disabled={download.isPending} onClick={() => download.mutate()} aria-label={`Download ${a.fileName}`}>
          <Download aria-hidden className="size-3.5" />
          Download
        </button>
      ) : a.state === "pending" ? (
        <Badge variant="secondary">Checking…</Badge>
      ) : (
        <Badge variant="destructive">Not attached: {a.rejectReason}</Badge>
      )}
      {error ? (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      ) : null}
    </li>
  );
}
