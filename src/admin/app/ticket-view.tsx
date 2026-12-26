"use client";

import type { StaffTicketMessage } from "@patchpilot/api/admin";
import { rpcCode } from "@patchpilot/api/errors";
import { Badge } from "@patchpilot/ui/components/badge";
import { Label } from "@patchpilot/ui/components/label";
import { buttonClass } from "@patchpilot/ui/buttons";
import { formatBytes } from "@patchpilot/ui/file-picker";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { SelectField } from "@patchpilot/ui/select-field";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Download, Paperclip } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";

import { api } from "./api";
import { formatDateTime } from "./finance-dates";
import { useMe } from "./session";
import { canUseSupport, grantStatusLabel } from "./support-rules";
import { ticketKey, ticketStatusLabel, ticketStatusVariant, ticketsKey } from "./ticket-rules";
import { pageSize } from "./use-search-pages";

const errors: Partial<Record<string, string>> = {
  already_exists: "You already have an open request or access for this organization.",
  not_found: "That ticket or file is gone.",
  invalid_argument: "Check what you entered and try again.",
  permission_denied: "Only support staff work on tickets.",
  failed_precondition: "Downloads aren't configured for the staff API.",
};
const message = (err: unknown) => errors[rpcCode(err)] ?? "That didn't work. Try again.";

/** One ticket for support staff: the thread, reply, status, assignee, attachment downloads and asking the organization for access. */
export function TicketView({ ticketId }: { ticketId: string }) {
  const roles = useMe()?.roles ?? [];
  const back = (
    <Link href="/tickets" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft aria-hidden className="size-4" />
      Inbox
    </Link>
  );
  if (!canUseSupport(roles)) {
    return (
      <div className="space-y-4">
        {back}
        <EmptyState title="Support staff only.">Ask a staff admin for the support role if your work needs it.</EmptyState>
      </div>
    );
  }
  return (
    <div className="space-y-8">
      {back}
      <Thread ticketId={ticketId} />
    </div>
  );
}

function Thread({ ticketId }: { ticketId: string }) {
  const client = useQueryClient();
  const ticket = useQuery({ queryKey: ticketKey(ticketId), queryFn: () => api.tickets.getTicket({ ticketId }) });
  // The inbox answer carries who can be assigned; share its unfiltered first page's cache entry.
  const people = useQuery({
    queryKey: [...ticketsKey("all", "all"), "", ""],
    queryFn: () => api.tickets.listTickets({ status: "", assignee: "", pageSize, pageToken: "", search: "" }),
    select: (d) => d.assignees,
  });
  const refresh = () => {
    void client.invalidateQueries({ queryKey: ticketKey(ticketId) });
    void client.invalidateQueries({ queryKey: ["tickets"] });
  };
  const setStatus = useMutation({ mutationFn: (status: string) => api.tickets.setTicketStatus({ ticketId, status }), onSuccess: refresh });
  const assign = useMutation({ mutationFn: (assigneeId: string) => api.tickets.assignTicket({ ticketId, assigneeId }), onSuccess: refresh });
  const access = useMutation({ mutationFn: () => api.tickets.requestTicketAccess({ ticketId }), onSuccess: refresh });

  if (ticket.isError) {
    return rpcCode(ticket.error) === "not_found" ? (
      <EmptyState title="Ticket not found." />
    ) : (
      <LoadError what="this ticket" onRetry={() => void ticket.refetch()} retrying={ticket.isFetching} />
    );
  }
  if (ticket.isPending) return <Loading label="Loading ticket…" shape="rows" />;
  const t = ticket.data.ticket;
  const failed = setStatus.error ?? assign.error ?? access.error;
  const openRequest = ticket.data.accessRequests.find((g) => g.status === "requested" || g.status === "active");
  return (
    <>
      <PageHeader
        title={
          <>
            <span className="text-muted-foreground tabular-nums">#{t?.number}</span> {t?.subject}
          </>
        }
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Badge variant={ticketStatusVariant(t?.status ?? "")}>{ticketStatusLabel[t?.status ?? ""] ?? t?.status}</Badge>
            {t?.organizationName} · opened by {t?.createdByName}
          </span>
        }
      />
      <Section id="manage" title="Ticket">
        <div className="flex flex-wrap items-end gap-4">
          <SelectField
            label="Status"
            value={t?.status ?? "open"}
            onValueChange={(v) => setStatus.mutate(v)}
            options={Object.entries(ticketStatusLabel).map(([value, label]) => ({ value, label }))}
            disabled={setStatus.isPending}
            className="w-56"
          />
          <SelectField
            label="Assignee"
            value={t?.assigneeId || "nobody"}
            onValueChange={(v) => assign.mutate(v === "nobody" ? "" : v)}
            options={[{ value: "nobody", label: "Nobody" }, ...(people.data ?? []).map((p) => ({ value: p.id, label: p.name }))]}
            disabled={assign.isPending}
            className="w-56"
          />
          {openRequest ? (
            <p className="text-sm text-muted-foreground">Access {grantStatusLabel(openRequest.status).toLowerCase()}. It shows on the ticket for the customer&apos;s owners.</p>
          ) : (
            <button type="button" className={buttonClass.secondary} disabled={access.isPending} onClick={() => access.mutate()}>
              Request access
            </button>
          )}
        </div>
        {openRequest?.status === "active" ? (
          <p className="mt-3 text-sm">
            <Link href={`/support/${encodeURIComponent(t?.organizationId ?? "")}`} className="font-medium underline">
              Open the organization
            </Link>{" "}
            while access lasts.
          </p>
        ) : null}
        {failed ? (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {message(failed)}
          </p>
        ) : null}
      </Section>
      <ol aria-label="Messages" className="space-y-4">
        {ticket.data.messages.map((m) => (
          <Message key={m.id} ticketId={ticketId} message={m} />
        ))}
      </ol>
      <ReplyForm ticketId={ticketId} onSent={refresh} />
    </>
  );
}

function Message({ ticketId, message: m }: { ticketId: string; message: StaffTicketMessage }) {
  const staff = m.authorType === "staff";
  return (
    <li className={`rounded-lg border p-4 ${staff ? "bg-muted/50" : "bg-card"}`}>
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">{m.authorName}</span>
        <Badge variant="secondary">{staff ? "Support" : "Customer"}</Badge>
        <span className="text-xs text-muted-foreground">{formatDateTime(m.createTime)}</span>
      </p>
      <p className="mt-2 text-sm leading-6 break-words whitespace-pre-wrap">{m.body}</p>
      {m.attachments.length ? (
        <ul aria-label="Files" className="mt-3 space-y-1.5">
          {m.attachments.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-2 text-sm">
              <Paperclip aria-hidden className="size-4 text-muted-foreground" />
              <span className="min-w-0 truncate">{a.fileName}</span>
              <span className="text-xs text-muted-foreground">{formatBytes(Number(a.sizeBytes))}</span>
              {a.state === "ready" ? (
                <DownloadButton ticketId={ticketId} attachmentId={a.id} fileName={a.fileName} />
              ) : a.state === "pending" ? (
                <Badge variant="secondary">Being checked</Badge>
              ) : (
                <Badge variant="destructive">Rejected: {a.rejectReason}</Badge>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function DownloadButton({ ticketId, attachmentId, fileName }: { ticketId: string; attachmentId: string; fileName: string }) {
  const link = useMutation({
    mutationFn: () => api.tickets.getAttachmentLink({ ticketId, attachmentId }),
    onSuccess: (res) => window.location.assign(res.url),
  });
  return (
    <>
      <button type="button" aria-label={`Download ${fileName}`} disabled={link.isPending} onClick={() => link.mutate()} className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
        <Download aria-hidden className="size-3.5" />
        Download
      </button>
      {link.error ? (
        <span role="alert" className="text-xs text-destructive">
          {message(link.error)}
        </span>
      ) : null}
    </>
  );
}

function ReplyForm({ ticketId, onSent }: { ticketId: string; onSent: () => void }) {
  const id = useId();
  const [body, setBody] = useState("");
  const send = useMutation({
    mutationFn: () => api.tickets.replyTicket({ ticketId, body }),
    onSuccess: () => {
      setBody("");
      onSent();
    },
  });
  return (
    <Section id="reply" title="Answer the customer" description="The customer sees your name and this text; the ticket then waits on them.">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          send.mutate();
        }}
      >
        <Label htmlFor={id}>Your reply</Label>
        <textarea
          id={id}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          maxLength={10000}
          rows={5}
          className="block w-full max-w-2xl rounded-md border bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
        <button type="submit" className={buttonClass.primary} disabled={send.isPending || !body.trim()}>
          {send.isPending ? "Sending…" : "Send reply"}
        </button>
        {send.error ? (
          <p role="alert" className="text-sm text-destructive">
            {message(send.error)}
          </p>
        ) : null}
      </form>
    </Section>
  );
}
