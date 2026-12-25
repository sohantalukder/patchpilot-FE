import { DeploymentState, type Deployment, type Release, type Update, type UsagePoint } from "@patchpilot/api/customer";

import type { DaySummary } from "./usage-rules";

/** Change of the latest day's installations against the same weekday a week earlier; undefined without both days. */
export function weekChange(points: UsagePoint[], latest: DaySummary): number | undefined {
  const d = new Date(`${latest.day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 7);
  const before = d.toISOString().slice(0, 10);
  const prior = points.filter((p) => p.day === before).reduce((n, p) => n + p.installations, 0);
  if (prior === 0) return undefined;
  return Math.round(((latest.total - prior) / prior) * 100);
}

/** Deployments devices can receive now: live first (newest first), then paused, then awaiting approval. */
export function liveDeployments(deployments: Deployment[]): Deployment[] {
  const order = [DeploymentState.ACTIVE, DeploymentState.PAUSED, DeploymentState.AWAITING_APPROVAL, DeploymentState.APPROVED];
  const created = (d: Deployment) => (d.createTime ? Number(d.createTime.seconds) : 0);
  return deployments.filter((d) => order.includes(d.state)).sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state) || created(b) - created(a));
}

/**
 * Share of the latest day's installations running an update that is live now: how much of the fleet the current
 * rollouts reach. Undefined when nothing is live or nothing was reported.
 */
export function coverage(latest: DaySummary | undefined, deployments: Deployment[]): number | undefined {
  const live = new Set(deployments.filter((d) => d.state === DeploymentState.ACTIVE).map((d) => d.updateId));
  if (!latest || latest.total === 0 || live.size === 0) return undefined;
  const on = latest.updates.filter((u) => live.has(u.updateId)).reduce((n, u) => n + u.installations, 0);
  return Math.round((on / latest.total) * 100);
}

export type ReleaseRow = { release: Release; latestUpdate?: Update; updates: number };

/** Each store release with the newest update built for its runtime and how many there are. */
export function releaseRows(releases: Release[], updates: Update[]): ReleaseRow[] {
  const created = (x: { createTime?: { seconds: bigint } }) => (x.createTime ? Number(x.createTime.seconds) : 0);
  return [...releases]
    .sort((a, b) => created(b) - created(a))
    .map((release) => {
      const forRuntime = updates.filter((u) => u.runtimeId === release.runtimeId).sort((a, b) => created(b) - created(a));
      return { release, latestUpdate: forRuntime[0], updates: forRuntime.length };
    });
}
