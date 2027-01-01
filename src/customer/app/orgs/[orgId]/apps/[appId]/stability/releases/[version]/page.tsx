import { routes } from "../../../../../../../routes";
import { SessionGate } from "../../../../../../../session-gate";
import { ReleasePage } from "./release-page";

/** The version from its path segment; a segment that isn't valid percent-encoding is used as it is. */
function decoded(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string; version: string }> }) {
  const { orgId, appId, version } = await params;
  const v = decoded(version);
  return (
    <SessionGate returnTo={routes.appReleaseHealthVersion(orgId, appId, v)}>
      <ReleasePage orgId={orgId} appId={appId} version={v} />
    </SessionGate>
  );
}
