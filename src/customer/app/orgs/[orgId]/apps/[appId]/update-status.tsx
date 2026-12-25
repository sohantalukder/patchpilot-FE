import { DeploymentTrack, UpdateStatus, type Deployment } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";

/** Draft or signed, as a badge with a text label (never color alone). */
export function UpdateStatusBadge({ status }: { status: UpdateStatus }) {
  const signed = status === UpdateStatus.SIGNED;
  return <Badge variant={signed ? "info" : "neutral"}>{signed ? "Signed" : "Draft"}</Badge>;
}

/** The start of an ID or digest, enough to tell rows apart. */
export function shortId(id: string): string {
  return id.length > 12 ? `${id.slice(0, 12)}…` : id;
}

/** How people name an update: its number within the app and platform. IDs stay behind "Copy ID". */
export function updateLabel(number: number): string {
  return number > 0 ? `Update #${number}` : "Update";
}

/** A data deployment ships a signed data revision instead of an update (ADR-0028). */
export const isDataDeployment = (d: Pick<Deployment, "track">) => d.track === DeploymentTrack.DATA;

/** What a deployment ships, as people name it: "Update #12", or "Revision #3" for data. */
export function deploymentLabel(d: Pick<Deployment, "track" | "updateNumber" | "revisionNumber">): string {
  return isDataDeployment(d) ? `Revision #${d.revisionNumber}` : updateLabel(d.updateNumber);
}
