"use client";

import { DeploymentState } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { formatTimestamp } from "../../../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { platformLabel } from "../../../../app-rules";
import { getDeployment, orgKeys } from "../../../../queries";
import { percentLabel } from "../../deployment-rules";
import { DeploymentStateBadge } from "../../deployment-state";
import { shortId } from "../../update-status";
import { ApprovalPanel } from "./approval-panel";
import { RolloutPanel } from "./rollout-panel";

type Props = { orgId: string; appId: string; deploymentId: string; path: string };

/** One deployment: what goes where, its approval, rollout controls and signed steps. */
export function DeploymentDetail({ orgId, appId, deploymentId, path }: Props) {
  const q = useQuery({ queryKey: orgKeys.deployment(orgId, appId, deploymentId), queryFn: () => getDeployment(orgId, appId, deploymentId) });
  useEndSessionOnUnauthenticated(q.error);
  const appPath = `/orgs/${encodeURIComponent(orgId)}/apps/${encodeURIComponent(appId)}`;
  const back = (
    <Link href={appPath} className="text-sm font-medium text-muted-foreground underline-offset-4 hover:underline">
      ← App
    </Link>
  );

  if (q.isPending) {
    return (
      <p role="status" className="text-muted-foreground">
        Loading deployment…
      </p>
    );
  }
  if (q.isError) {
    const code = rpcCode(q.error);
    if (code === "not_found" || code === "permission_denied") {
      return (
        <div className="space-y-4">
          {back}
          <div className="rounded-lg border border-border bg-card p-6">
            <h1 className="font-heading text-xl font-semibold">Deployment not found</h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">It may not exist, or it belongs to an organization you&apos;re not in.</p>
          </div>
        </div>
      );
    }
    return <LoadError what="this deployment" onRetry={() => void q.refetch()} retrying={q.isFetching} />;
  }

  const { deployment: d, steps, approvalRequest } = q.data;
  const requested = formatTimestamp(d.createTime);
  const approvalExpires = formatTimestamp(d.approvalExpireTime);
  const pending = steps.find((s) => !s.published);
  const canRoll = d.state === DeploymentState.APPROVED || d.state === DeploymentState.ACTIVE || d.state === DeploymentState.PAUSED;

  return (
    <div className="space-y-8">
      <div>
        {back}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="break-all font-heading text-2xl font-semibold tracking-tight">Deployment {shortId(d.id)}</h1>
          <DeploymentStateBadge state={d.state} />
        </div>
        <p className="mt-1 break-all font-mono text-sm text-muted-foreground">{d.id}</p>
      </div>

      <section aria-labelledby="deployment-facts" className="rounded-lg border border-border bg-card p-6">
        <h2 id="deployment-facts" className="sr-only">
          Details
        </h2>
        <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Channel</dt>
            <dd>
              <span className="font-mono">{d.channel}</span> · {platformLabel(d.platform)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Update</dt>
            <dd className="font-mono">
              <Link href={`${appPath}/updates/${encodeURIComponent(d.updateId)}`} className="underline underline-offset-4">
                {shortId(d.updateId)}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Rollout</dt>
            <dd className="tabular-nums">
              {percentLabel(d.currentBasisPoints)} of an approved {percentLabel(d.maxBasisPoints)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Generation</dt>
            <dd className="tabular-nums">{d.latestGeneration === 0n ? "None published yet" : String(d.latestGeneration)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Requested</dt>
            <dd>
              {requested ? <time dateTime={requested.iso}>{requested.text}</time> : "—"}
              {d.requestedByToken ? " · CLI" : null}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Approval</dt>
            <dd>
              {!d.approvalRequired
                ? "Not needed on this channel"
                : approvalExpires && d.state === DeploymentState.APPROVED
                  ? `Approved; usable until ${approvalExpires.text}`
                  : d.state === DeploymentState.AWAITING_APPROVAL
                    ? "Waiting"
                    : "Decided"}
            </dd>
          </div>
        </dl>
      </section>

      {d.state === DeploymentState.AWAITING_APPROVAL ? (
        <ApprovalPanel orgId={orgId} appId={appId} deployment={d} approvalRequest={approvalRequest} path={path} />
      ) : null}
      {canRoll ? <RolloutPanel orgId={orgId} appId={appId} deployment={d} pending={pending} /> : null}

      <section aria-labelledby="steps-heading" className="space-y-4">
        <h2 id="steps-heading" className="font-heading text-lg font-semibold">
          Signed steps
        </h2>
        {steps.length === 0 ? (
          <p className="text-sm text-muted-foreground">No steps yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Generation</th>
                  <th scope="col" className="px-4 py-3 font-medium">Step</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Valid until</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {steps.map((s) => {
                  const expires = formatTimestamp(s.expireTime);
                  return (
                    <tr key={s.id}>
                      <td className="px-4 py-3 tabular-nums">{String(s.generation)}</td>
                      <td className="px-4 py-3">{s.action === "withdraw" ? "Withdraw" : `Roll out to ${percentLabel(s.basisPoints)}`}</td>
                      <td className="px-4 py-3">{s.published ? "Published" : "Waiting for signature"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{expires ? <time dateTime={expires.iso}>{expires.text}</time> : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
