"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { FilePicker } from "@patchpilot/ui/file-picker";
import { PageHeader } from "@patchpilot/ui/page";
import { TextField } from "@patchpilot/ui/text-field";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { actionErrorMessage } from "../../../../action-error";
import { api } from "../../../../api";
import { routes } from "../../../../routes";
import { OrgPage } from "../../org-page";
import { orgKeys } from "../../queries";
import { uploadAll } from "../attachments";
import { useFileQueue } from "../file-queue";
import { MessageField } from "../message-field";
import { accept, fileHint } from "../ticket-rules";

/** Opens a ticket: subject, message and files. Files upload once the ticket exists; then the thread opens. */
export function NewTicketPage({ orgId }: { orgId: string }) {
  return <OrgPage orgId={orgId}>{() => <NewTicketForm orgId={orgId} />}</OrgPage>;
}

export function NewTicketForm({ orgId }: { orgId: string }) {
  const router = useRouter();
  const client = useQueryClient();
  const queue = useFileQueue();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [created, setCreated] = useState<number>();

  async function submit() {
    setBusy(true);
    setError(undefined);
    try {
      const t = await api.tickets.createTicket({ organizationId: orgId, subject, body });
      setCreated(t.number);
      void client.invalidateQueries({ queryKey: orgKeys.tickets(orgId) });
      const failed: string[] = [];
      await uploadAll(orgId, t.number, t.messageId, queue.files, (key, state, note) => {
        queue.report(key, state, note);
        if (state === "failed") failed.push(key);
      });
      if (failed.length === 0) router.push(routes.ticket(orgId, t.number));
    } catch (err) {
      setError(actionErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader title="New ticket" description="Tell us what happened and what you expected. Attach screenshots, logs or exports if they help." />
      <form
        className="max-w-2xl space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy && created === undefined) void submit();
        }}
      >
        <TextField label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} required minLength={3} maxLength={200} disabled={busy || created !== undefined} />
        <MessageField label="Message" value={body} onChange={setBody} disabled={busy || created !== undefined} />
        <FilePicker label="Attach files" files={queue.files} onPick={queue.pick} onRemove={queue.remove} accept={accept} hint={fileHint} error={queue.error} disabled={busy || created !== undefined} />
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {created !== undefined && !busy ? (
          <p role="status" className="text-sm">
            Ticket #{created} is open, but some files weren&apos;t attached.{" "}
            <Link href={routes.ticket(orgId, created)} className="font-medium underline">
              Open the ticket
            </Link>{" "}
            to try them again.
          </p>
        ) : (
          <div className="flex gap-2">
            <button type="submit" className={buttonClass.primary} disabled={busy}>
              {busy ? "Sending…" : "Open ticket"}
            </button>
            <Link href={routes.support(orgId)} className={buttonClass.secondary}>
              Cancel
            </Link>
          </div>
        )}
      </form>
    </div>
  );
}
