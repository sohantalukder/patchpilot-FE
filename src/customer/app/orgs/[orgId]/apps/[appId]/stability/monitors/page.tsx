import { Suspense } from "react";

import { routes } from "../../../../../../routes";
import { SessionGate } from "../../../../../../session-gate";
import { MonitorsPage } from "./monitors-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appMonitors(orgId, appId)}>
      <Suspense>
        <MonitorsPage orgId={orgId} appId={appId} />
      </Suspense>
    </SessionGate>
  );
}
