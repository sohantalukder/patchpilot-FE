import { routes } from "../../../../../../routes";
import { SessionGate } from "../../../../../../session-gate";
import { SizesPage } from "./sizes-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appSizes(orgId, appId)}>
      <SizesPage orgId={orgId} appId={appId} />
    </SessionGate>
  );
}
