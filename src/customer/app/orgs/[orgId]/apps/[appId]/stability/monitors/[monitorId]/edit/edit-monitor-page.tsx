"use client";

import { Loading, PageHeader } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { api } from "../../../../../../../../api";
import { routes } from "../../../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../../../session";
import { orgKeys } from "../../../../../../queries";
import { MonitoringLoadState } from "../../../monitoring-load-state";
import { MonitorForm } from "../../monitor-form";

/** Edit monitor: the editor filled with the monitor as last saved; saving names that version. */
export function EditMonitorPage({ orgId, appId, monitorId }: { orgId: string; appId: string; monitorId: string }) {
  const monitor = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "monitor", monitorId],
    queryFn: () => api.monitoring.getMonitor({ organizationId: orgId, appId, id: monitorId }),
    refetchOnWindowFocus: false,
  });
  useEndSessionOnUnauthenticated(monitor.error);
  const m = monitor.data?.monitor;
  let body;
  if (monitor.isPending) body = <Loading label="Loading the monitor…" />;
  else if (monitor.isError || !m) body = <MonitoringLoadState error={monitor.error} what="the monitor" missing="This monitor doesn't exist, or was deleted." onRetry={() => void monitor.refetch()} retrying={monitor.isFetching} />;
  else body = <MonitorForm key={`${m.id}-${m.version}`} orgId={orgId} appId={appId} monitor={m} />;
  return (
    <div className="space-y-6">
      <PageHeader
        title={m ? `Edit ${m.fields?.name ?? "monitor"}` : "Edit monitor"}
        description={
          <Link href={routes.appMonitor(orgId, appId, monitorId)} className="underline-offset-4 hover:underline">
            Back to the monitor
          </Link>
        }
      />
      {body}
    </div>
  );
}
