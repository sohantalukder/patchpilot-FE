"use client";

import { Framework } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";

import { api } from "../../../../../api";
import { listOrganizations, organizationsKey } from "../../../../../organization-list-query";
import { canManage, canManageIssues } from "../../../../../permissions";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { getApp, orgKeys } from "../../../queries";
import { IssueList } from "./issue-list";
import { GroupingRules } from "./grouping-rules";
import { CodeSettings } from "./code-settings";
import { ScrubRules } from "./scrub-rules";
import { ScreenshotSettings } from "./screenshot-settings";
import { SourceMapList } from "./source-map-list";
import { ProfileSettings } from "./profile-settings";
import { ReplaySettings } from "./replay-settings";
import { TraceSettings } from "./trace-settings";
import { SetupChecklist } from "./setup-checklist";
import { nextStep, setupSteps } from "./setup-steps";
import { StabilityNav } from "./stability-nav";

/** How often the checklist looks again while monitoring is on and a step is still waiting for a device. */
const pollMs = 5000;

/** An app's Stability area (ADR-0036 §7): the Setup checklist while it is incomplete (one line once done), then the issues. */
export function StabilityPage({ orgId, appId }: { orgId: string; appId: string }) {
  const app = useQuery({ queryKey: orgKeys.app(orgId, appId), queryFn: () => getApp(orgId, appId) });
  const setup = useQuery({
    queryKey: orgKeys.monitoringSetup(orgId, appId),
    queryFn: () => api.monitoring.getMonitoringSetup({ organizationId: orgId, appId }),
    refetchInterval: (q) => (q.state.data?.monitoring === "on" && nextStep(setupSteps(q.state.data, app.data?.framework)) ? pollMs : false),
  });
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  useEndSessionOnUnauthenticated(setup.error ?? app.error);

  const header = (
    <PageHeader
      title="Stability"
      description="Errors, logs and sessions from your app's users, redacted on the device before they're sent."
      actions={<StabilityNav orgId={orgId} appId={appId} current="issues" />}
    />
  );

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
  const complete = nextStep(setupSteps(setup.data, app.data.framework)) === undefined;
  const checklist = <SetupChecklist orgId={orgId} app={app.data} setup={setup.data} canEdit={role !== undefined && canManage(role)} />;
  return (
    <div className="space-y-8">
      {header}
      {complete ? (
        <details className="group">
          <summary className="w-fit cursor-pointer text-sm text-muted-foreground hover:text-foreground">
            <h2 className="inline text-sm font-medium text-foreground">Setup complete</h2>
            <span> · your app&apos;s SDK reached PatchPilot and a test error arrived. Show the steps</span>
          </summary>
          <div className="mt-3">{checklist}</div>
        </details>
      ) : (
        <Section id="setup" title="Setup" description="Each step turns green when PatchPilot sees it happen on a device.">
          {checklist}
        </Section>
      )}
      <Section id="issues" title="Issues" description="Errors grouped by cause, most recently seen first. Counts cover the period you pick.">
        <IssueList orgId={orgId} appId={appId} canManage={role !== undefined && canManageIssues(role)} />
      </Section>
      <Section id="screenshots" title="Screenshots and frames" description="The masked screen at each error and in the 30 seconds before it. Kept 14 days, never in backups.">
        <ScreenshotSettings orgId={orgId} appId={appId} setup={setup.data} canEdit={role !== undefined && canManage(role)} />
      </Section>
      <Section id="tracing" title="Tracing" description="How many screens send their trace: the screen load, taps and HTTP calls around each error.">
        <TraceSettings orgId={orgId} appId={appId} setup={setup.data} canEdit={role !== undefined && canManage(role)} />
        <ProfileSettings orgId={orgId} appId={appId} setup={setup.data} canEdit={role !== undefined && canManage(role)} />
      </Section>
      <Section id="replay" title="Session replay" description="Record a share of sessions as masked frames, to watch what happened before and after an error.">
        <ReplaySettings orgId={orgId} appId={appId} setup={setup.data} canEdit={role !== undefined && canManage(role)} />
      </Section>
      <Section id="grouping" title="Grouping rules" description="Decide which errors share an issue, and which frames are your code.">
        <GroupingRules orgId={orgId} appId={appId} canEdit={role !== undefined && canManage(role)} />
      </Section>
      <Section id="scrubbing" title="Scrubbing rules" description="Hide text and drop keys in every record before it is stored, on top of the built-in redaction.">
        <ScrubRules orgId={orgId} appId={appId} canEdit={role !== undefined && canManage(role)} />
      </Section>
      <Section id="code-links" title="Code links" description="Open frames in your repository, suggest and assign owners, and create tracker issues from an issue page.">
        <CodeSettings orgId={orgId} appId={appId} canEdit={role !== undefined && canManage(role)} />
      </Section>
      {app.data.framework === Framework.REACT_NATIVE ? (
        <Section id="source-maps" title="Source maps" description="The maps uploaded for your JavaScript bundles, newest first. An error is readable once its bundle's map is ready.">
          <SourceMapList orgId={orgId} appId={appId} />
        </Section>
      ) : (
        <Section id="symbol-files" title="Symbol files" description="R8 mappings, native line tables and dSYMs uploaded for your builds, newest first. A crash is readable once its build's files are ready.">
          <SourceMapList orgId={orgId} appId={appId} reactNative={false} />
        </Section>
      )}
    </div>
  );
}
