import { DeploymentState } from "@patchpilot/api/customer";

const stateLabels: Record<DeploymentState, string> = {
  [DeploymentState.UNSPECIFIED]: "Unknown",
  [DeploymentState.AWAITING_APPROVAL]: "Awaiting approval",
  [DeploymentState.APPROVED]: "Approved",
  [DeploymentState.REJECTED]: "Rejected",
  [DeploymentState.ACTIVE]: "Active",
  [DeploymentState.PAUSED]: "Paused",
  [DeploymentState.SUPERSEDED]: "Superseded",
  [DeploymentState.WITHDRAWN]: "Withdrawn",
};

/** A deployment state as a text badge (never color alone). */
export function DeploymentStateBadge({ state }: { state: DeploymentState }) {
  const tone =
    state === DeploymentState.ACTIVE
      ? "border-success text-success"
      : state === DeploymentState.AWAITING_APPROVAL || state === DeploymentState.PAUSED
        ? "border-warning text-warning"
        : state === DeploymentState.REJECTED || state === DeploymentState.WITHDRAWN
          ? "border-destructive text-destructive"
          : "border-border text-muted-foreground";
  return <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone}`}>{stateLabels[state]}</span>;
}
