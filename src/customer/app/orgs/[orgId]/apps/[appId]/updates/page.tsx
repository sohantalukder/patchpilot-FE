import { PageHeader } from "@patchpilot/ui/page";

import { routes } from "../../../../../routes";
import { SessionGate } from "../../../../../session-gate";
import { UpdateList } from "../update-list";

export default async function UpdatesPage({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appUpdates(orgId, appId)}>
      <div className="space-y-6">
        <PageHeader title="Updates" description="Created and signed in the CLI with your content key. Open a signed update to deploy it." />
        <UpdateList orgId={orgId} appId={appId} />
      </div>
    </SessionGate>
  );
}
