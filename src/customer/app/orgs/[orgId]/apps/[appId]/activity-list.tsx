"use client";

import type { Deployment } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { EmptyState, panelClass } from "@patchpilot/ui/page";
import Link from "next/link";

import { formatDateTime } from "../../../../dates";
import { routes } from "../../../../routes";
import { platformLabel } from "../../app-rules";
import { DeploymentStateBadge } from "./deployment-state";
import { deploymentLabel, isDataDeployment } from "./update-status";

/** The app's latest deployments, newest first, as a short activity log. */
export function ActivityList({ orgId, appId, deployments, limit = 6 }: { orgId: string; appId: string; deployments: Deployment[]; limit?: number }) {
  const created = (d: Deployment) => (d.createTime ? Number(d.createTime.seconds) : 0);
  const recent = [...deployments].sort((a, b) => created(b) - created(a)).slice(0, limit);
  if (recent.length === 0) return <EmptyState title="No deployments yet." />;
  return (
    <ol aria-label="Recent activity" className={`${panelClass} divide-y`}>
      {recent.map((d) => {
        const when = formatDateTime(d.createTime);
        return (
          <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm">
            <Link href={routes.deployment(orgId, appId, d.id)} className="font-medium hover:underline">
              {deploymentLabel(d)}
            </Link>
            {isDataDeployment(d) ? <Badge variant="neutral">Data</Badge> : null}
            <span className="text-muted-foreground">
              to {d.channel} · {platformLabel(d.platform)}
            </span>
            <DeploymentStateBadge state={d.state} />
            {when ? (
              <time dateTime={when.iso} className="ml-auto text-xs text-muted-foreground">
                {when.text}
              </time>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
