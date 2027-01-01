import { routes } from "../../../../../../../routes";
import { SessionGate } from "../../../../../../../session-gate";
import { ReplayPage } from "./replay-page";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ orgId: string; appId: string; sessionId: string }>;
  searchParams: Promise<{ at?: string }>;
}) {
  const { orgId, appId, sessionId } = await params;
  const { at } = await searchParams;
  const when = at ? Date.parse(at) : NaN;
  return (
    <SessionGate returnTo={routes.appReplay(orgId, appId, sessionId, at)}>
      <ReplayPage orgId={orgId} appId={appId} sessionId={sessionId} at={Number.isNaN(when) ? undefined : when} />
    </SessionGate>
  );
}
