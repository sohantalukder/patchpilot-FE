"use client";

import type { Channel } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { actionErrorMessage } from "../../../../action-error";
import { api } from "../../../../api";
import { signInHref } from "../../../../sign-in-card";
import { orgKeys } from "../../queries";

/**
 * Owners choose whether deployments to a channel need a second member's approval. The API requires a sign-in from
 * the last 10 minutes and audits the change; a stale sign-in gets a link to sign in again.
 */
export function ApprovalSwitch({ orgId, appId, channel }: { orgId: string; appId: string; channel: Channel }) {
  const client = useQueryClient();
  const set = useMutation({
    mutationFn: (required: boolean) => api.apps.setChannelApproval({ organizationId: orgId, appId, channelId: channel.id, approvalRequired: required }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.app(orgId, appId) }),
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
        onClick={() => set.mutate(!on)}
        className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
      >
        <span aria-hidden className={`relative inline-block h-4 w-7 shrink-0 rounded-full transition-colors ${on ? "bg-brand" : "bg-muted-foreground/30"}`}>
          <span className={`absolute top-0.5 left-0.5 size-3 rounded-full bg-white shadow-sm transition-transform ${on ? "translate-x-3" : "translate-x-0"}`} />
        </span>
        Approval {on ? "required" : "off"}
      </button>
      {set.isError ? (
        rpcCode(set.error) === "failed_precondition" ? (
          <p role="alert" className="mt-1 text-xs text-warning">
            Confirm it&apos;s you first:{" "}
            <a href={signInHref(window.location.pathname, true)} className="font-medium underline">
              sign in again
            </a>
            , then switch it.
          </p>
        ) : (
          <p role="alert" className="mt-1 text-xs text-destructive">
            {actionErrorMessage(set.error, { permission_denied: "Only owners change approval." })}
          </p>
        )
      ) : null}
    </div>
  );
}
