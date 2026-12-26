import { routes } from "../../../../../routes";
import { SessionGate } from "../../../../../session-gate";
import { StorePage } from "./store-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appStore(orgId, appId)}>
      <StorePage orgId={orgId} appId={appId} />
    </SessionGate>
  );
}
