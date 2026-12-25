import { DeploymentState, type Deployment } from "@patchpilot/api/customer";
import { timestampDate } from "@bufbuild/protobuf/wkt";

/** States of deployments that reached devices; only these supersede or get superseded. */
const wentLive = new Set([DeploymentState.ACTIVE, DeploymentState.PAUSED, DeploymentState.SUPERSEDED, DeploymentState.WITHDRAWN]);

const time = (d: Deployment) => (d.createTime ? timestampDate(d.createTime).getTime() : 0);

/**
 * The deployment this one replaced on its channel and platform, and the one that replaced it.
 * Derived from the app's deployment list: the API has no explicit link.
 */
export function supersession(all: Deployment[], d: Deployment): { supersedes?: Deployment; supersededBy?: Deployment } {
  const line = all.filter((o) => o.id !== d.id && o.track === d.track && o.schema?.name === d.schema?.name && o.schema?.major === d.schema?.major && o.channel === d.channel && o.platform === d.platform && wentLive.has(o.state));
  const before = line.filter((o) => time(o) < time(d)).sort((a, b) => time(b) - time(a));
  const after = line.filter((o) => time(o) > time(d)).sort((a, b) => time(a) - time(b));
  return {
    supersedes: wentLive.has(d.state) ? before[0] : undefined,
    supersededBy: d.state === DeploymentState.SUPERSEDED ? after[0] : undefined,
  };
}
