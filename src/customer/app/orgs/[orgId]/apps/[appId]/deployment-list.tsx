"use client";

import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { formatTimestamp } from "../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { platformLabel } from "../../app-rules";
import { listDeployments, orgKeys } from "../../queries";
import { percentLabel } from "./deployment-rules";
import { DeploymentStateBadge } from "./deployment-state";
import { shortId } from "./update-status";

/** Deployments, newest first, with their rollout and state. */
export function DeploymentList({ orgId, appId }: { orgId: string; appId: string }) {
  const deployments = useQuery({ queryKey: orgKeys.deployments(orgId, appId), queryFn: () => listDeployments(orgId, appId) });
  useEndSessionOnUnauthenticated(deployments.error);
  const base = `/orgs/${encodeURIComponent(orgId)}/apps/${encodeURIComponent(appId)}`;

  let body;
  if (deployments.isPending) {
    body = (
      <p role="status" className="text-muted-foreground">
        Loading deployments…
      </p>
    );
  } else if (deployments.isError) {
    body = <LoadError what="the deployments" onRetry={() => void deployments.refetch()} retrying={deployments.isFetching} />;
  } else if (deployments.data.length === 0) {
    body = (
      <div className="rounded-lg border border-dashed border-border p-6">
        <p className="font-medium">No deployments yet.</p>
        <p className="mt-1 max-w-prose text-sm leading-6 text-muted-foreground">
          Open a signed update below and choose Deploy, or use the CLI. Each rollout step is then signed with your deployment key.
        </p>
      </div>
    );
  } else {
    body = (
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-border text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Deployment</th>
              <th scope="col" className="px-4 py-3 font-medium">Channel</th>
              <th scope="col" className="px-4 py-3 font-medium">State</th>
              <th scope="col" className="px-4 py-3 font-medium">Rollout</th>
              <th scope="col" className="px-4 py-3 font-medium">Requested</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {deployments.data.map((d) => {
              const when = formatTimestamp(d.createTime);
              return (
                <tr key={d.id}>
                  <td className="px-4 py-3 font-mono">
                    <Link href={`${base}/deployments/${encodeURIComponent(d.id)}`} className="underline underline-offset-4" aria-label={`Deployment ${d.id}`}>
                      {shortId(d.id)}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono">{d.channel}</span> · {platformLabel(d.platform)}
                  </td>
                  <td className="px-4 py-3">
                    <DeploymentStateBadge state={d.state} />
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {percentLabel(d.currentBasisPoints)} of {percentLabel(d.maxBasisPoints)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {when ? <time dateTime={when.iso}>{when.text}</time> : null}
                    {d.requestedByToken ? " · CLI" : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section aria-labelledby="deployments-heading" className="space-y-4">
      <h2 id="deployments-heading" className="font-heading text-lg font-semibold">
        Deployments
      </h2>
      {body}
    </section>
  );
}
