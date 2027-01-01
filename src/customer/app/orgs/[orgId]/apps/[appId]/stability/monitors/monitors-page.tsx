"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { Badge } from "@patchpilot/ui/components/badge";
import { EmptyState, Loading, PageHeader } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { api } from "../../../../../../api";
import { formatRelative } from "../../../../../../dates";
import { listOrganizations, organizationsKey } from "../../../../../../organization-list-query";
import { canManageIssues } from "../../../../../../permissions";
import { routes } from "../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { orgKeys } from "../../../../queries";
import { MonitoringLoadState } from "../monitoring-load-state";
import { StabilityNav } from "../stability-nav";
import { FiringTable } from "./firing-table";
import { conditionText, statusOf, targetText } from "./monitor-rules";

/** The query key of the organization's monitor targets. */
export const targetsKey = (orgId: string) => ["monitor-targets", orgId] as const;

/**
 * An app's monitors (ADR-0048): a Rules tab listing each with its status in words, what it watches, who it tells and
 * when it last fired, and a History tab with every monitor's firings. Roles that manage issues create and edit them.
 */
export function MonitorsPage({ orgId, appId }: { orgId: string; appId: string }) {
  const pathname = usePathname();
  const history = useSearchParams().get("tab") === "history";
  const list = useQuery({ queryKey: [...orgKeys.app(orgId, appId), "monitors"], queryFn: () => api.monitoring.listMonitors({ organizationId: orgId, appId }), enabled: !history });
  const targets = useQuery({ queryKey: targetsKey(orgId), queryFn: () => api.monitoring.getMonitorTargets({ organizationId: orgId }), enabled: !history });
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const role = orgs.data?.find((o) => o.id === orgId)?.myRole;
  const canEdit = role !== undefined && canManageIssues(role);
  useEndSessionOnUnauthenticated(list.error);

  let body;
  if (history) {
    body = <FiringTable orgId={orgId} appId={appId} />;
  } else if (list.isPending) {
    body = <Loading label="Loading monitors…" />;
  } else if (list.isError) {
    body = <MonitoringLoadState error={list.error} what="the monitors" missing="App not found." onRetry={() => void list.refetch()} retrying={list.isFetching} />;
  } else if (list.data.monitors.length === 0) {
    body = (
      <EmptyState title="No monitors yet.">
        {canEdit ? "Create one to hear about new or regressed issues, or when crash-free sessions drop." : "Someone who manages issues can create the first one."}
      </EmptyState>
    );
  } else {
    body = (
      <div className="overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th scope="col" className="px-4 py-2 font-medium">Monitor</th>
              <th scope="col" className="px-4 py-2 font-medium">Status</th>
              <th scope="col" className="hidden px-4 py-2 font-medium md:table-cell">Condition</th>
              <th scope="col" className="hidden px-4 py-2 font-medium lg:table-cell">Sends to</th>
              <th scope="col" className="hidden px-4 py-2 font-medium sm:table-cell">Last fired</th>
            </tr>
          </thead>
          <tbody>
            {list.data.monitors.map((m) => {
              const f = m.fields!;
              const status = statusOf(m);
              const fired = formatRelative(m.lastFiredTime);
              return (
                <tr key={m.id} className="border-b last:border-b-0 align-top">
                  <td className="px-4 py-3">
                    <Link href={routes.appMonitor(orgId, appId, m.id)} className="font-medium underline-offset-4 hover:underline">
                      {f.name}
                    </Link>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{f.kind === "issue" ? "Issue" : "Number"}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={status.tone}>{status.label}</Badge>
                  </td>
                  <td className="hidden max-w-96 px-4 py-3 break-words md:table-cell">{conditionText(f)}</td>
                  <td className="hidden max-w-64 px-4 py-3 break-words text-muted-foreground lg:table-cell">{targetText(f, targets.data)}</td>
                  <td className="hidden px-4 py-3 whitespace-nowrap text-muted-foreground sm:table-cell">
                    {fired ? (
                      <time dateTime={fired.iso} title={fired.full}>
                        {fired.text}
                      </time>
                    ) : (
                      "Never"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  const tab = (label: string, here: boolean, href: string) => (
    <Link href={href} aria-current={here ? "page" : undefined} className={`-mb-px border-b-2 px-1 pb-2 text-sm ${here ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
      {label}
    </Link>
  );
  return (
    <div className="space-y-6">
      <PageHeader title="Monitors" description="Alerts on issues and on numbers such as crash-free sessions, sent by email, webhook or Slack." actions={<StabilityNav orgId={orgId} appId={appId} current="monitors" />} />
      <div className="flex flex-wrap items-end justify-between gap-3 border-b">
        <nav aria-label="Monitors" className="flex gap-5">
          {tab("Rules", !history, pathname)}
          {tab("History", history, `${pathname}?tab=history`)}
        </nav>
        {canEdit ? (
          <Link href={routes.appMonitorNew(orgId, appId)} className={`${buttonClass.primary} mb-2`}>
            Create monitor
          </Link>
        ) : null}
      </div>
      {body}
    </div>
  );
}
