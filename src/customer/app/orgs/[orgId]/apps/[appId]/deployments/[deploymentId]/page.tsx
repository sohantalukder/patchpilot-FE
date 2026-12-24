import { ConsoleShell } from "@patchpilot/ui/console-shell";

import { SessionGate } from "../../../../../../session-gate";
import { DeploymentDetail } from "./deployment-detail";

export default async function DeploymentPage({ params }: { params: Promise<{ orgId: string; appId: string; deploymentId: string }> }) {
  const { orgId, appId, deploymentId } = await params;
  const path = `/orgs/${encodeURIComponent(orgId)}/apps/${encodeURIComponent(appId)}/deployments/${encodeURIComponent(deploymentId)}`;
  return (
    <ConsoleShell surface="Customer console" tone="customer">
      <SessionGate returnTo={path}>
        <DeploymentDetail orgId={orgId} appId={appId} deploymentId={deploymentId} path={path} />
      </SessionGate>
    </ConsoleShell>
  );
}
