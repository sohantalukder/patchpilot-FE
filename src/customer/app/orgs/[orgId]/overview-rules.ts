import { DeploymentState, Platform, type Deployment } from "@patchpilot/api/customer";

import { isDataDeployment } from "./apps/[appId]/update-status";

export type ChannelLine = { id: string; channel: string; platform: Platform; updateId: string; basisPoints: number; paused: boolean };

/**
 * What each channel serves now: its live or paused code deployment per platform, production first. A channel with
 * nothing live is left out; the card says so when every channel is empty. Data deployments (ADR-0028) don't count:
 * the sidebar's "Live update" dot and the apps table's channel chips are about code updates.
 */
export function liveChannels(deployments: Deployment[]): ChannelLine[] {
  const lines = deployments
    .filter((d) => !isDataDeployment(d) && (d.state === DeploymentState.ACTIVE || d.state === DeploymentState.PAUSED))
    .map((d) => ({ id: d.id, channel: d.channel, platform: d.platform, updateId: d.updateId, basisPoints: d.currentBasisPoints, paused: d.state === DeploymentState.PAUSED }));
  return lines.sort((a, b) => rank(a.channel) - rank(b.channel) || a.channel.localeCompare(b.channel) || a.platform - b.platform);
}

function rank(channel: string) {
  return channel === "production" ? 0 : 1;
}

/** Compact counts for the usage panel: 51.6K, 1.2M. */
export function compact(n: number | bigint): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(Number(n));
}

export type ChannelChip = { channel: string; platforms: Platform[]; basisPoints: number; paused: boolean };

/**
 * One chip per channel for the apps list: the platforms it serves, its widest rollout, and paused only when nothing
 * on that channel is live. Production first.
 */
export function channelChips(deployments: Deployment[]): ChannelChip[] {
  const chips = new Map<string, ChannelChip>();
  for (const l of liveChannels(deployments)) {
    const c = chips.get(l.channel) ?? { channel: l.channel, platforms: [], basisPoints: 0, paused: true };
    if (!c.platforms.includes(l.platform)) c.platforms.push(l.platform);
    if (!l.paused) {
      c.paused = false;
      c.basisPoints = Math.max(c.basisPoints, l.basisPoints);
    }
    chips.set(l.channel, c);
  }
  return [...chips.values()];
}

/** The quota strip shows from this share of the month's activations, before the limit's hold banner takes over. */
export const QUOTA_WARN_AT = 0.8;

/** Whether the org home should show the quota strip: near the limit but not yet past it (the banner covers that). */
export function nearQuota(used: number, limit: number, overLimit: boolean): boolean {
  return !overLimit && limit > 0 && used >= limit * QUOTA_WARN_AT;
}
