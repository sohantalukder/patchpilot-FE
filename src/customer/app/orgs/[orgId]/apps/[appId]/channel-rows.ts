import { DeploymentState, type App, type Deployment, type Platform } from "@patchpilot/api/customer";

import { isDataDeployment } from "./update-status";

export type ChannelRow = {
  channel: string;
  protected: boolean;
  platform: Platform;
  /** What devices on this target can receive now (live or paused), newest first when runtimes differ. */
  live?: Deployment;
  /** A deployment waiting for approval on this target, if any. */
  waiting?: Deployment;
};

/** One row per channel and platform the app has, production first, each with what it serves now. */
export function channelRows(app: App, deployments: Deployment[]): ChannelRow[] {
  const created = (d: Deployment) => (d.createTime ? Number(d.createTime.seconds) : 0);
  const newest = (ds: Deployment[]) => [...ds].sort((a, b) => created(b) - created(a))[0];
  const channels = [...app.channels].sort((a, b) => Number(b.name === "production") - Number(a.name === "production") || a.name.localeCompare(b.name));
  return channels.flatMap((c) =>
    app.platforms.map((p) => {
      const here = deployments.filter((d) => !isDataDeployment(d) && d.channel === c.name && d.platform === p.platform);
      return {
        channel: c.name,
        protected: c.protected,
        platform: p.platform,
        live: newest(here.filter((d) => d.state === DeploymentState.ACTIVE)) ?? newest(here.filter((d) => d.state === DeploymentState.PAUSED)),
        waiting: newest(here.filter((d) => d.state === DeploymentState.AWAITING_APPROVAL)),
      };
    }),
  );
}
