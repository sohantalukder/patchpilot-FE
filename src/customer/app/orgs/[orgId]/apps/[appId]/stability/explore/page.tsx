import { routes } from "../../../../../../routes";
import { SessionGate } from "../../../../../../session-gate";
import { ExplorePage } from "./explore-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appExplore(orgId, appId)}>
      <ExplorePage orgId={orgId} appId={appId} />
    </SessionGate>
  );
}
