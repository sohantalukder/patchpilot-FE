"use client";

import { PageHeader } from "@patchpilot/ui/page";
import Link from "next/link";

import { routes } from "../../../../../../../routes";
import { MonitorForm } from "../monitor-form";

/** Create monitor: the editor for a new monitor, under the Monitors breadcrumb. */
export function NewMonitorPage({ orgId, appId }: { orgId: string; appId: string }) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Create monitor"
        description={
          <Link href={routes.appMonitors(orgId, appId)} className="underline-offset-4 hover:underline">
            Monitors
          </Link>
        }
      />
      <MonitorForm orgId={orgId} appId={appId} />
    </div>
  );
}
