import { routes } from "../../../../../../../routes";
import { SessionGate } from "../../../../../../../session-gate";
import { TracePage } from "./trace-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string; traceId: string }> }) {
  const { orgId, appId, traceId } = await params;
  return (
    <SessionGate returnTo={routes.appTrace(orgId, appId, traceId)}>
      <TracePage orgId={orgId} appId={appId} traceId={traceId} />
    </SessionGate>
  );
}
