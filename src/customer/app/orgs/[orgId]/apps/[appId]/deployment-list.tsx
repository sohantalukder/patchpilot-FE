"use client";

import { EmptyState, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { formatTimestamp } from "../../../../dates";
import { routes } from "../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { platformLabel } from "../../app-rules";
import { listDeployments, orgKeys } from "../../queries";
import { DataTable, Td, Th, Tr } from "./data-table";
import { percentLabel } from "./deployment-rules";
import { DeploymentStateBadge } from "./deployment-state";
import { RolloutMeter } from "./rollout-meter";
import { shortId } from "./update-status";

/** Deployments, newest first, with their rollout and state. */
export function DeploymentList({ orgId, appId }: { orgId: string; appId: string }) {
  const deployments = useQuery({ queryKey: orgKeys.deployments(orgId, appId), queryFn: () => listDeployments(orgId, appId) });
  useEndSessionOnUnauthenticated(deployments.error);

  let body;
  if (deployments.isPending) {
    body = (
      <Loading label="Loading deployments…" shape="rows" />
    );
  } else if (deployments.isError) {
    body = <LoadError what="the deployments" onRetry={() => void deployments.refetch()} retrying={deployments.isFetching} />;
  } else if (deployments.data.length === 0) {
    body = (
      <EmptyState title="No deployments yet.">
        Open a signed update on the Updates tab and choose Deploy, or use the CLI. Each rollout step is then signed with your deployment key.
      </EmptyState>
    );
  } else {
    body = (
      <DataTable
        minWidth="44rem"
        head={
          <>
            <Th>Deployment</Th>
            <Th>Channel</Th>
            <Th>State</Th>
            <Th>Rollout</Th>
            <Th>Requested</Th>
          </>
        }
      >
        {deployments.data.map((d) => {
          const when = formatTimestamp(d.createTime);
          return (
            <Tr key={d.id}>
              <Td className="font-mono text-[13px]">
                <Link href={routes.deployment(orgId, appId, d.id)} className="font-medium text-info underline-offset-4 hover:underline" aria-label={`Deployment ${d.id}`}>
                  {shortId(d.id)}
                </Link>
              </Td>
              <Td>
                <span className="font-mono text-[13px]">{d.channel}</span> <span className="text-muted-foreground">· {platformLabel(d.platform)}</span>
              </Td>
              <Td>
                <DeploymentStateBadge state={d.state} />
              </Td>
              <Td>
                <div className="flex items-center gap-3">
                  <RolloutMeter current={d.currentBasisPoints} max={d.maxBasisPoints} />
                  <span className="whitespace-nowrap font-mono text-[13px]">
                    {percentLabel(d.currentBasisPoints)} of {percentLabel(d.maxBasisPoints)}
                  </span>
                </div>
              </Td>
              <Td className="text-muted-foreground">
                {when ? <time dateTime={when.iso}>{when.text}</time> : null}
                {d.requestedByToken ? " · CLI" : null}
              </Td>
            </Tr>
          );
        })}
      </DataTable>
    );
  }

  return (
    <section id="deployments" aria-label="Deployments">
      {body}
    </section>
  );
}
