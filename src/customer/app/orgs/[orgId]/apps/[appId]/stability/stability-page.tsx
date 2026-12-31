"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";

import { api } from "../../../../../api";
import { listOrganizations, organizationsKey } from "../../../../../organization-list-query";
import { canManage } from "../../../../../permissions";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { getApp, orgKeys } from "../../../queries";
import { SetupChecklist } from "./setup-checklist";
import { nextStep, setupSteps } from "./setup-steps";

/** How often the checklist looks again while monitoring is on and a step is still waiting for a device. */
const pollMs = 5000;

/** An app's Stability area (ADR-0036 §7). In this release it holds the Setup checklist. */
export function StabilityPage({ orgId, appId }: { orgId: string; appId: string }) {
  const app = useQuery({ queryKey: orgKeys.app(orgId, appId), queryFn: () => getApp(orgId, appId) });
  const setup = useQuery({
    queryKey: orgKeys.monitoringSetup(orgId, appId),
    queryFn: () => api.monitoring.getMonitoringSetup({ organizationId: orgId, appId }),
    refetchInterval: (q) => (q.state.data?.monitoring === "on" && nextStep(setupSteps(q.state.data)) ? pollMs : false),
  });
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  useEndSessionOnUnauthenticated(setup.error ?? app.error);

  const header = <PageHeader title="Stability" description="Errors, logs and sessions from your app's users, redacted on the device before they're sent." />;

  if (setup.isPending || app.isPending) {
    return (
      <div className="space-y-6">
        {header}
        <Loading label="Loading monitoring setup…" shape="cards" count={1} />
      </div>
    );
  }
  if (setup.isError || app.isError || !setup.data) {
    const code = rpcCode(setup.error ?? app.error);
    return (
      <div className="space-y-6">
        {header}
        {code === "permission_denied" ? (
          <EmptyState title="Your role can't see monitoring.">Billing members don&apos;t see app errors and logs. Ask an owner or admin for another role.</EmptyState>
        ) : code === "not_found" || !setup.data ? (
          <EmptyState title="App not found.">It may not exist, or it belongs to an organization you&apos;re not in.</EmptyState>
        ) : (
          <LoadError what="the monitoring setup" onRetry={() => void setup.refetch()} retrying={setup.isFetching} />
        )}
      </div>
    );
  }

  const role = orgs.data?.find((o) => o.id === orgId)?.myRole;
  const complete = nextStep(setupSteps(setup.data)) === undefined;
  return (
    <div className="space-y-8">
      {header}
      <Section
        id="setup"
        title={complete ? "Setup complete" : "Setup"}
        description={complete ? "Your app's SDK reached PatchPilot and a test error arrived." : "Each step turns green when PatchPilot sees it happen on a device."}
      >
        <SetupChecklist orgId={orgId} app={app.data} setup={setup.data} canEdit={role !== undefined && canManage(role)} />
      </Section>
      {complete ? (
        <EmptyState title="Errors are being stored.">Grouping them into issues, with the steps before each one, is the next part of Stability.</EmptyState>
      ) : null}
    </div>
  );
}
