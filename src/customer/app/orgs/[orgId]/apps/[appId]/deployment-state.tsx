import { DeploymentState } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";

const states: Record<DeploymentState, { label: string; variant: "info" | "success" | "warning" | "neutral" | "danger" }> = {
  [DeploymentState.UNSPECIFIED]: { label: "Unknown", variant: "neutral" },
  [DeploymentState.AWAITING_APPROVAL]: { label: "Awaiting approval", variant: "warning" },
  [DeploymentState.APPROVED]: { label: "Approved", variant: "info" },
  [DeploymentState.REJECTED]: { label: "Rejected", variant: "danger" },
  [DeploymentState.ACTIVE]: { label: "Active", variant: "success" },
  [DeploymentState.PAUSED]: { label: "Paused", variant: "warning" },
  [DeploymentState.SUPERSEDED]: { label: "Superseded", variant: "neutral" },
  [DeploymentState.WITHDRAWN]: { label: "Withdrawn", variant: "danger" },
};

/** A deployment state as a text badge (never color alone). */
export function DeploymentStateBadge({ state }: { state: DeploymentState }) {
  const s = states[state];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}
