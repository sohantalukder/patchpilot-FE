import { SessionGate } from "../../../../session-gate";
import { NotificationsPage } from "../notifications-page";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/settings/notifications`}>
      <NotificationsPage orgId={orgId} />
    </SessionGate>
  );
}
