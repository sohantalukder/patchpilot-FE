import { PageHeader } from "@patchpilot/ui/page";

import { routes } from "../../../../../routes";
import { SessionGate } from "../../../../../session-gate";
import { ReactNativeOnly } from "../react-native-only";
import { AppInsights } from "./app-insights";

export default async function InsightsPage({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appInsights(orgId, appId)}>
      <ReactNativeOnly orgId={orgId} appId={appId} title="Insights">
        <div className="space-y-6">
          <PageHeader
            title="Insights"
            description="What devices report about this app: how many run it, which updates and versions they run, and how delivery is going."
          />
          <AppInsights orgId={orgId} appId={appId} />
        </div>
      </ReactNativeOnly>
    </SessionGate>
  );
}
