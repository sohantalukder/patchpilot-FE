import { routes } from "../../../../../routes";
import { SessionGate } from "../../../../../session-gate";
import { DataPage } from "./data-page";
import { dataTabs, type DataTab } from "./data-rules";

export default async function Page({ params, searchParams }: { params: Promise<{ orgId: string; appId: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { orgId, appId } = await params;
  const { tab } = await searchParams;
  const initial: DataTab = dataTabs.find((t) => t.id === tab)?.id ?? "config";
  return (
    <SessionGate returnTo={routes.appData(orgId, appId)}>
      <DataPage orgId={orgId} appId={appId} tab={initial} />
    </SessionGate>
  );
}
