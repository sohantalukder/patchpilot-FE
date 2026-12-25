"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { FilePicker } from "@patchpilot/ui/file-picker";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { actionErrorMessage } from "../../../../action-error";
import { api } from "../../../../api";
import { orgKeys } from "../../queries";
import { uploadAll } from "../attachments";
import { useFileQueue } from "../file-queue";
import { MessageField } from "../message-field";
import { accept, fileHint } from "../ticket-rules";

/** A reply with files. Replying to a resolved ticket reopens it. */
export function ReplyForm({ orgId, number, resolved }: { orgId: string; number: number; resolved: boolean }) {
  const client = useQueryClient();
  const queue = useFileQueue();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function submit() {
    setBusy(true);
    setError(undefined);
    try {
      const sent = await api.tickets.replyTicket({ organizationId: orgId, number, body });
      setBody("");
      let failed = false;
      await uploadAll(orgId, number, sent.messageId, queue.files, (key, state, note) => {
        queue.report(key, state, note);
        failed ||= state === "failed";
      });
      if (!failed) queue.clear();
      void client.invalidateQueries({ queryKey: orgKeys.ticket(orgId, number) });
      void client.invalidateQueries({ queryKey: orgKeys.tickets(orgId) });
    } catch (err) {
      setError(actionErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      aria-label="Reply"
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy) void submit();
      }}
    >
      <MessageField label="Your reply" value={body} onChange={setBody} disabled={busy} />
      <FilePicker label="Attach files" files={queue.files} onPick={queue.pick} onRemove={queue.remove} accept={accept} hint={fileHint} error={queue.error} disabled={busy} />
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={buttonClass.primary} disabled={busy}>
          {busy ? "Sending…" : "Send reply"}
        </button>
        {resolved ? <span className="text-sm text-muted-foreground">Replying reopens this ticket.</span> : null}
      </div>
    </form>
  );
}
