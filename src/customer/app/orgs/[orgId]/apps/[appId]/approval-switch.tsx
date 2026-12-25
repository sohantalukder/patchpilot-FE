"use client";

import type { Channel } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Dialog, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@patchpilot/ui/components/dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { actionErrorMessage } from "../../../../action-error";
import { api } from "../../../../api";
import { orgKeys } from "../../queries";

/**
 * Owners choose whether deployments to a channel need a second member's approval (audited by the API). Turning it on
 * happens at once; turning it off is confirmed in a dialog, because it also approves whatever is waiting on the channel.
 */
export function ApprovalSwitch({ orgId, appId, channel }: { orgId: string; appId: string; channel: Channel }) {
  const client = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const set = useMutation({
    mutationFn: (required: boolean) => api.apps.setChannelApproval({ organizationId: orgId, appId, channelId: channel.id, approvalRequired: required }),
    onSuccess: () => {
      setConfirming(false);
      void client.invalidateQueries({ queryKey: orgKeys.app(orgId, appId) });
      void client.invalidateQueries({ queryKey: orgKeys.deployments(orgId, appId) });
    },
  });
  const on = channel.protected;
  return (
    <div className="mt-1.5">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={`Require approval for ${channel.name}`}
        disabled={set.isPending}
        onClick={() => (on ? setConfirming(true) : set.mutate(true))}
        className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
      >
        <span aria-hidden className={`relative inline-block h-4 w-7 shrink-0 rounded-full transition-colors ${on ? "bg-brand" : "bg-muted-foreground/30"}`}>
          <span className={`absolute top-0.5 left-0.5 size-3 rounded-full bg-white shadow-sm transition-transform ${on ? "translate-x-3" : "translate-x-0"}`} />
        </span>
        Approval {on ? "required" : "off"}
      </button>
      {set.isError && !confirming ? (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {actionErrorMessage(set.error, { permission_denied: "Only owners change approval." })}
        </p>
      ) : null}
      <Dialog open={confirming} onOpenChange={(open) => !set.isPending && setConfirming(open)}>
        <DialogPortal>
          <DialogOverlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
          <DialogContent className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-xl border bg-popover p-6 text-popover-foreground shadow-lg">
            <DialogTitle className="text-base font-semibold">Turn off approval for {channel.name}?</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Deployments to {channel.name} will no longer need a second member&apos;s approval. Any deployment waiting for approval on this channel is
              approved now and can roll out. You can turn approval back on at any time.
            </DialogDescription>
            {set.isError ? (
              <p role="alert" className="text-sm text-destructive">
                {actionErrorMessage(set.error, { permission_denied: "Only owners change approval." })}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <button type="button" className={buttonClass.secondary} disabled={set.isPending} onClick={() => setConfirming(false)}>
                Cancel
              </button>
              <button type="button" className={buttonClass.danger} disabled={set.isPending} onClick={() => set.mutate(false)}>
                {set.isPending ? "Turning off…" : "Turn off approval"}
              </button>
            </div>
          </DialogContent>
        </DialogPortal>
      </Dialog>
    </div>
  );
}
