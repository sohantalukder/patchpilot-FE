import { routes } from "../../../../../../routes";
import { SessionGate } from "../../../../../../session-gate";
import { ReplaysPage } from "./replays-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appReplays(orgId, appId)}>
      <ReplaysPage orgId={orgId} appId={appId} />
    </SessionGate>
  );
}
