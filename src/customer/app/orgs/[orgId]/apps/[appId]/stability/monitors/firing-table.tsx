"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { api } from "../../../../../../api";
import { formatRelative } from "../../../../../../dates";
import { routes } from "../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { orgKeys } from "../../../../queries";
import { MonitoringLoadState } from "../monitoring-load-state";
import { firingLevel, firingSent, firingWhat } from "./monitor-rules";

const pageSize = 50;

/**
 * A monitor's history, or every monitor's when monitorId is empty, newest first, 50 a page: the level, what it was
 * about (the issue, linked, or the value read), when, and what it sent or paused.
 */
export function FiringTable({ orgId, appId, monitorId = "", measure, dataset }: { orgId: string; appId: string; monitorId?: string; measure?: string; dataset?: string }) {
  const pages = usePageTokens(monitorId);
  const list = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "monitor-firings", monitorId, pages.token],
    queryFn: () => api.monitoring.listMonitorFirings({ organizationId: orgId, appId, monitorId, pageSize, pageToken: pages.token }),
  });
  useEndSessionOnUnauthenticated(list.error);

  if (list.isPending) return <Loading label="Loading history…" />;
  if (list.isError) return <MonitoringLoadState error={list.error} what="the history" missing="Monitor not found." onRetry={() => void list.refetch()} retrying={list.isFetching} />;
  if (list.data.firings.length === 0 && pages.page === 1) {
    return <EmptyState title="Nothing has fired yet.">{monitorId ? "Each time this monitor fires, warns or resolves, it shows here." : "Firings of every monitor show here for 90 days."}</EmptyState>;
  }
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th scope="col" className="px-4 py-2 font-medium">Level</th>
              {monitorId ? null : <th scope="col" className="px-4 py-2 font-medium">Monitor</th>}
              <th scope="col" className="px-4 py-2 font-medium">What</th>
              <th scope="col" className="px-4 py-2 font-medium">When</th>
              <th scope="col" className="px-4 py-2 font-medium">Sent</th>
            </tr>
          </thead>
          <tbody>
            {list.data.firings.map((f) => {
              const level = firingLevel(f);
              const at = formatRelative(f.createTime);
              const what = firingWhat(f, f.monitorKind === "metric" ? measure : undefined, dataset);
              return (
                <tr key={f.id} className="border-b last:border-b-0 align-top">
                  <td className="px-4 py-2.5">
                    <Badge variant={level.tone}>{level.label}</Badge>
                  </td>
                  {monitorId ? null : (
                    <td className="px-4 py-2.5">
                      <Link href={routes.appMonitor(orgId, appId, f.monitorId)} className="font-medium underline-offset-4 hover:underline">
                        {f.monitorName}
                      </Link>
                    </td>
                  )}
                  <td className="max-w-80 px-4 py-2.5 break-words">
                    {f.monitorKind === "issue" ? (
                      <Link href={routes.appIssue(orgId, appId, f.issueNumber)} className="underline-offset-4 hover:underline">
                        {what}
                      </Link>
                    ) : (
                      <span className="font-mono text-[13px]">{what}</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap text-muted-foreground">
                    {at ? (
                      <time dateTime={at.iso} title={at.full}>
                        {at.text}
                      </time>
                    ) : null}
                  </td>
                  <td className="px-4 py-2.5 text-muted-foreground">{firingSent(f)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pager page={pages.page} nextToken={list.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={list.isFetching} count={list.data.firings.length} pageSize={pageSize} />
    </div>
  );
}
