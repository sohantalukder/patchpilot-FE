"use client";

import type { Deployment } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { actionErrorMessage } from "../../../../../../action-error";
import { api } from "../../../../../../api";
import { signInHref } from "../../../../../../sign-in-card";
import { orgKeys } from "../../../../queries";

type Props = { orgId: string; appId: string; deployment: Deployment; approvalRequest: string; path: string };

/** Approve or reject exactly the request shown. The API checks role, a different person and a recent sign-in. */
export function ApprovalPanel({ orgId, appId, deployment: d, approvalRequest, path }: Props) {
  const client = useQueryClient();
  const decide = useMutation({
    mutationFn: (approve: boolean) =>
      api.deployments.decideDeployment({ organizationId: orgId, appId, deploymentId: d.id, approvalDigest: d.approvalDigest, approve }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: orgKeys.deployment(orgId, appId, d.id) });
      void client.invalidateQueries({ queryKey: orgKeys.deployments(orgId, appId) });
    },
  });
  const stepUp = decide.isError && rpcCode(decide.error) === "failed_precondition";

  return (
    <section aria-labelledby="approval-heading" className="rounded-lg border border-warning bg-card p-6">
      <h2 id="approval-heading" className="font-heading text-lg font-semibold">
        Approval
      </h2>
      {d.requestedByMe ? (
        <p className="mt-2 text-sm leading-6 text-muted-foreground">You requested this deployment, so another member must approve it.</p>
      ) : (
        <>
          <p className="mt-2 max-w-prose text-sm leading-6 text-muted-foreground">
            Approving lets this update roll out on this channel up to the largest rollout below. You may be asked to sign in again first.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => decide.mutate(true)} disabled={decide.isPending} className={buttonClass.primary}>
              {decide.isPending ? "Working…" : "Approve"}
            </button>
            <ConfirmButton label="Reject" confirmLabel="Reject this deployment" onConfirm={() => decide.mutate(false)} pending={decide.isPending} />
          </div>
        </>
      )}
      {stepUp ? (
        <p role="alert" className="mt-3 text-sm">
          For approvals you must have signed in within the last 10 minutes.{" "}
          <a href={signInHref(path, true)} className="font-medium underline underline-offset-4">
            Sign in again
          </a>{" "}
          and approve once more.
        </p>
      ) : decide.isError ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {actionErrorMessage(decide.error, {
            permission_denied: "Only owners, admins and approvers can decide, and not on their own requests.",
            invalid_argument: "This request changed since you opened it. Reload and review it again.",
            aborted: "Someone already decided this deployment. Reload the page.",
          })}
        </p>
      ) : null}
      <details className="mt-4">
        <summary className="cursor-pointer text-sm font-medium">What you approve</summary>
        <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-background p-3 font-mono text-xs leading-5">
          {prettyJSON(approvalRequest)}
        </pre>
        <p className="mt-2 break-all font-mono text-xs text-muted-foreground">SHA-256 {d.approvalDigest}</p>
      </details>
    </section>
  );
}

function prettyJSON(s: string): string {
  try {
    return JSON.stringify(JSON.parse(s), null, 2);
  } catch {
    return s;
  }
}
