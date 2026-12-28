"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { Badge } from "@patchpilot/ui/components/badge";
import { Label } from "@patchpilot/ui/components/label";
import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";

import { api } from "./api";
import { contactRequestKey, contactStateLabel, contactStateVariant, contactTopicLabel } from "./contact-rules";
import { formatDateTime } from "./finance-dates";
import { useMe } from "./session";
import { canUseSupport } from "./support-rules";

const errors: Partial<Record<string, string>> = {
  not_found: "That contact request is gone.",
  invalid_argument: "A reply is 1 to 10,000 characters.",
  permission_denied: "Only support staff answer contact requests.",
  failed_precondition: "This request is closed, so it takes no more replies.",
};
const message = (err: unknown) => errors[rpcCode(err)] ?? "That didn't work. Try again.";

/** One contact request for support staff: the message, replies sent by email, a reply box and closing. Opening it marks it read. */
export function ContactView({ requestId }: { requestId: string }) {
  const roles = useMe()?.roles ?? [];
  const back = (
    <Link href="/contact" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft aria-hidden className="size-4" />
      Contact requests
    </Link>
  );
  return (
    <div className="space-y-8">
      {back}
      {canUseSupport(roles) ? <Request requestId={requestId} /> : <EmptyState title="Support staff only.">Ask a staff admin for the support role if your work needs it.</EmptyState>}
    </div>
  );
}

function Request({ requestId }: { requestId: string }) {
  const client = useQueryClient();
  const request = useQuery({ queryKey: contactRequestKey(requestId), queryFn: () => api.contact.getContactRequest({ requestId }) });
  const refresh = () => {
    void client.invalidateQueries({ queryKey: contactRequestKey(requestId) });
    void client.invalidateQueries({ queryKey: ["contact-requests"] });
  };
  const close = useMutation({ mutationFn: () => api.contact.closeContactRequest({ requestId }), onSuccess: refresh });

  if (request.isError) {
    return rpcCode(request.error) === "not_found" ? (
      <EmptyState title="Contact request not found.">It may have been closed more than 12 months ago and deleted.</EmptyState>
    ) : (
      <LoadError what="this contact request" onRetry={() => void request.refetch()} retrying={request.isFetching} />
    );
  }
  if (request.isPending) return <Loading label="Loading contact request…" shape="rows" />;
  const c = request.data.request;
  const closed = c?.state === "closed";
  return (
    <>
      <PageHeader
        title={c?.name ?? ""}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Badge variant={contactStateVariant(c?.state ?? "")}>{contactStateLabel[c?.state ?? ""] ?? c?.state}</Badge>
            <span>{contactTopicLabel[c?.topic ?? ""] ?? c?.topic}</span>· {c?.email} · sent {formatDateTime(c?.createTime)}
          </span>
        }
      />
      <ol aria-label="Messages" className="space-y-4">
        <li className="rounded-lg border bg-card p-4">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium">{c?.name}</span>
            <Badge variant="secondary">Sender</Badge>
            <span className="text-xs text-muted-foreground">{formatDateTime(c?.createTime)}</span>
          </p>
          <p className="mt-2 text-sm leading-6 break-words whitespace-pre-wrap">{request.data.message}</p>
        </li>
        {request.data.replies.map((r) => (
          <li key={r.id} className="rounded-lg border bg-muted/50 p-4">
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium">{r.staffName}</span>
              <Badge variant="secondary">Support</Badge>
              <span className="text-xs text-muted-foreground">{formatDateTime(r.createTime)}</span>
              <span className="text-xs text-muted-foreground">{r.sendTime ? "Emailed" : "Waiting to be emailed"}</span>
            </p>
            <p className="mt-2 text-sm leading-6 break-words whitespace-pre-wrap">{r.body}</p>
          </li>
        ))}
      </ol>
      {closed ? (
        <p className="text-sm text-muted-foreground">Closed {formatDateTime(c?.closeTime)}. It takes no more replies and is deleted 12 months after closing.</p>
      ) : (
        <>
          <ReplyForm requestId={requestId} email={c?.email ?? ""} onSent={refresh} />
          <Section id="close" title="Close" description="Close the request when nothing more is needed. A closed request takes no more replies.">
            <button type="button" className={buttonClass.secondary} disabled={close.isPending} onClick={() => close.mutate()}>
              {close.isPending ? "Closing…" : "Close request"}
            </button>
            {close.error ? (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {message(close.error)}
              </p>
            ) : null}
          </Section>
        </>
      )}
    </>
  );
}

function ReplyForm({ requestId, email, onSent }: { requestId: string; email: string; onSent: () => void }) {
  const id = useId();
  const [body, setBody] = useState("");
  const send = useMutation({
    mutationFn: () => api.contact.replyContactRequest({ requestId, body }),
    onSuccess: () => {
      setBody("");
      onSent();
    },
  });
  return (
    <Section id="reply" title="Reply by email" description={`We email this text to ${email}. Their answer goes to the support mailbox, not here.`}>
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
