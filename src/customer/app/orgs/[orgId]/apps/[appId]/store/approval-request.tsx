"use client";

import type { StoreAction } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { formatRelative } from "../../../../../dates";
import { routes } from "../../../../../routes";
import { signInHref } from "../../../../../sign-in-card";
import { orgKeys } from "../../../queries";
import { canonicalRows, describeAction, requesterLabel, shortDigest } from "./store-rules";

type Props = { orgId: string; appId: string; action: StoreAction; canApprove: boolean };

/**
 * One production store change waiting for a second member: what it does, who asked, when it expires and exactly
 * what the digest covers. Approve or reject names that digest; the API checks role, a different person and a
 * sign-in within 10 minutes.
 */
export function ApprovalRequest({ orgId, appId, action: a, canApprove }: Props) {
  const client = useQueryClient();
  const decide = useMutation({
    mutationFn: (approve: boolean) => api.store.decideStoreAction({ organizationId: orgId, appId, actionId: a.id, approvalDigest: a.approvalDigest, approve }),
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.storeActions(orgId, appId) }),
  });
  const stepUp = decide.isError && rpcCode(decide.error) === "failed_precondition";
  const expires = formatRelative(a.expireTime);
  const asked = formatRelative(a.createTime);

  return (
    <li className="rounded-xl border border-warning/30 bg-warning-soft p-5 shadow-xs">
      <p className="text-sm font-medium">{a.action ? `${describeAction(a.action)}.` : "A store change."}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {requesterLabel(a)}
        {asked ? (
          <>
            {" · asked "}
            <time dateTime={asked.iso} title={asked.full}>
              {asked.text}
            </time>
          </>
        ) : null}
        {expires ? (
          <>
            {" · expires "}
            <time dateTime={expires.iso} title={expires.full}>
              {expires.text}
            </time>
          </>
        ) : null}
        {" · "}
        {a.runner === "cli" ? "the CLI runs it after approval" : "PatchPilot runs it with the saved key after approval"}
      </p>

      {a.requestedByMe ? (
        <p className="mt-3 text-sm">You asked for this change, so another member must approve it.</p>
      ) : canApprove ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => decide.mutate(true)} disabled={decide.isPending} className={buttonClass.primary}>
            {decide.isPending ? "Working…" : "Approve"}
          </button>
          <ConfirmButton label="Reject" confirmLabel="Reject this change" onConfirm={() => decide.mutate(false)} pending={decide.isPending} />
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">An owner, admin or approver can approve it.</p>
      )}

      {stepUp ? (
        <p role="alert" className="mt-3 text-sm">
          For approvals you must have signed in within the last 10 minutes.{" "}
          <a href={signInHref(routes.appStore(orgId, appId), true)} className="font-medium underline underline-offset-4">
            Sign in again
          </a>{" "}
          and approve once more.
        </p>
      ) : decide.isError ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {actionErrorMessage(decide.error, {
            permission_denied: "Only owners, admins and approvers can decide, and not on their own requests.",
            invalid_argument: "This request changed since you opened it. Reload and review it again.",
            aborted: "This request was already decided or has expired. Reload the page.",
          })}
        </p>
      ) : null}

      <details className="mt-4">
        <summary className="cursor-pointer text-sm font-medium">What you approve</summary>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border bg-card p-3 text-sm">
          {canonicalRows(a.canonicalRequest).map((row) => (
            <div key={row.label} className="contents">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="min-w-0 font-mono text-[13px] [overflow-wrap:anywhere]">{row.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 font-mono text-xs text-muted-foreground" title={a.approvalDigest}>
          SHA-256 {shortDigest(a.approvalDigest)}
        </p>
      </details>
    </li>
  );
}
