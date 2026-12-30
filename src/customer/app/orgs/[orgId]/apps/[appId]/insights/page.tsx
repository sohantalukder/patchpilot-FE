import { PageHeader } from "@patchpilot/ui/page";

import { routes } from "../../../../../routes";
import { SessionGate } from "../../../../../session-gate";
import { AppInsights } from "./app-insights";

export default async function InsightsPage({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appInsights(orgId, appId)}>
      <div className="space-y-6">
          <PageHeader
            title="Insights"
            description="How many devices run this app, how often, and on which versions."
          />
          <AppInsights orgId={orgId} appId={appId} />
      </div>
    </SessionGate>
  );
}
