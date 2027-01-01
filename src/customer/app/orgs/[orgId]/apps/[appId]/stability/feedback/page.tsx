import { routes } from "../../../../../../routes";
import { SessionGate } from "../../../../../../session-gate";
import { FeedbackPage } from "./feedback-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appFeedback(orgId, appId)}>
      <FeedbackPage orgId={orgId} appId={appId} />
    </SessionGate>
  );
}
