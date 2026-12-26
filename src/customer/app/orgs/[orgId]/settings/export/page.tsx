import { SessionGate } from "../../../../session-gate";
import { ExportPage } from "../export-page";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/settings/export`}>
      <ExportPage orgId={orgId} />
    </SessionGate>
  );
}
