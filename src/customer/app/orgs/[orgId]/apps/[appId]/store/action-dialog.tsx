"use client";

import { Platform, type StoreAction, type StoreRelease } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Checkbox } from "@patchpilot/ui/components/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@patchpilot/ui/components/dialog";
import { SelectField } from "@patchpilot/ui/select-field";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { orgKeys } from "../../../queries";
import { asksPercent, buildAction, initialForm, type ActionFields } from "./action-input";
import { describeAction, opLabel, storeName, type StoreOp } from "./store-rules";

const priorities = [{ value: "none", label: "Not set" }, ...[0, 1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: n === 5 ? "5 (most urgent)" : String(n) }))];

type Props = { orgId: string; appId: string; release: StoreRelease; op: StoreOp; onClose: () => void };

/** Confirms one store change for a release and queues it; a production change then waits for approval. */
export function ActionDialog({ orgId, appId, release: r, op, onClose }: Props) {
  const client = useQueryClient();
  const [form, setForm] = useState(() => initialForm(r, op));
  const [problem, setProblem] = useState<string>();
  const queue = useMutation({
    mutationFn: (action: ActionFields) => api.store.queueStoreAction({ organizationId: orgId, appId, action }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.storeActions(orgId, appId) }),
  });
  useEndSessionOnUnauthenticated(queue.error);
  const built = buildAction(r, op, form);
  const done: StoreAction | undefined = queue.data?.action;

  function submit(event: FormEvent) {
    event.preventDefault();
    if ("error" in built) return setProblem(built.error);
    queue.mutate(built.action);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !queue.isPending && onClose()}>
      <DialogPortal>
        <DialogOverlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
        <DialogContent className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 space-y-4 overflow-y-auto rounded-xl border bg-popover p-6 text-popover-foreground shadow-lg">
          <DialogTitle className="text-base font-semibold">
            {opLabel(op, r.platform)}: {r.version} ({r.build})
          </DialogTitle>
          {done ? (
            <>
              <DialogDescription className="text-sm">
                {done.state === "awaiting_approval"
                  ? "Waiting for approval. Another owner, admin or approver must approve it under Approval requests before PatchPilot makes the change."
                  : `Queued. PatchPilot is making the change in ${storeName(r.platform)}; its result shows under Approval requests.`}
              </DialogDescription>
              <div className="flex justify-end">
                <button type="button" className={buttonClass.primary} onClick={onClose}>
                  Done
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-4">
              <DialogDescription className="text-sm text-muted-foreground">
                {"action" in built ? `${describeAction(built.action)}.` : "Check the values below."}
                {r.platform === Platform.IOS || op === "promote" || r.track === "production" ? " This is a production change, so it may need a second member's approval." : ""}
              </DialogDescription>
              {asksPercent(op) ? (
                <TextField
                  label={op === "promote" ? "Staged rollout (%)" : "Rollout (%)"}
                  name="store-percent"
                  inputMode="decimal"
                  autoComplete="off"
                  value={form.percent}
                  onChange={(e) => (setForm({ ...form, percent: e.target.value }), setProblem(undefined))}
                  hint={op === "promote" ? "Leave empty to release to everyone." : "Above 0 and below 100."}
                  error={problem}
                  className="max-w-40"
                />
              ) : null}
              {op === "promote" ? (
                <SelectField
                  label="In-app update priority"
                  value={form.priority === "" ? "none" : form.priority}
                  onValueChange={(v) => setForm({ ...form, priority: v === "none" ? "" : v })}
                  options={priorities}
                  hint="Play's priority for the in-app update prompt. It can only be set now."
                  className="max-w-56"
                />
              ) : null}
              {op === "submit" ? (
                <label className="flex min-h-10 cursor-pointer items-start gap-2.5 text-sm">
                  <Checkbox checked={form.phased} onCheckedChange={(on) => setForm({ ...form, phased: on === true })} className="mt-0.5" />
                  <span>
                    Phased release over 7 days
                    <span className="block text-xs text-muted-foreground">Apple doesn&apos;t phase an app&apos;s first version.</span>
                  </span>
                </label>
              ) : null}
              {queue.isError ? (
                <p role="alert" className="text-sm text-destructive">
                  {actionErrorMessage(queue.error, { permission_denied: "Only owners, admins and release managers run store actions.", failed_precondition: "This needs a saved store key." })}
                </p>
              ) : null}
              <div className="flex justify-end gap-2">
                <button type="button" className={buttonClass.secondary} disabled={queue.isPending} onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className={buttonClass.primary} disabled={queue.isPending}>
                  {queue.isPending ? "Queueing…" : opLabel(op, r.platform)}
                </button>
              </div>
            </form>
          )}
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}
