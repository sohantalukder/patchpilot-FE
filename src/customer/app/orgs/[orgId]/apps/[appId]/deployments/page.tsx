import { PageHeader } from "@patchpilot/ui/page";

import { routes } from "../../../../../routes";
import { SessionGate } from "../../../../../session-gate";
import { DeploymentList } from "../deployment-list";

export default async function DeploymentsPage({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appDeployments(orgId, appId)}>
      <div className="space-y-6">
        <PageHeader title="Deployments" description="What is rolling out on each channel, and how far. Each rollout step is signed with your deployment key." />
        <DeploymentList orgId={orgId} appId={appId} />
      </div>
    </SessionGate>
  );
}
