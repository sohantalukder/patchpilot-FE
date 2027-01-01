"use client";

import { timestampDate } from "@bufbuild/protobuf/wkt";
import { EmptyState, Loading, PageHeader } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { api } from "../../../../../../api";
import { formatRelative } from "../../../../../../dates";
import { routes } from "../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { orgKeys } from "../../../../queries";
import { MonitoringLoadState } from "../monitoring-load-state";
import { StabilityNav } from "../stability-nav";
import { clock } from "./replay-rules";

const th = "px-4 py-2 font-medium";

/** Recorded sessions (ADR-0056), newest first: when, how long, the build and how many errors each had. */
export function ReplaysPage({ orgId, appId }: { orgId: string; appId: string }) {
  const replays = useQuery({ queryKey: [...orgKeys.app(orgId, appId), "replays"], queryFn: () => api.monitoring.listReplays({ organizationId: orgId, appId }) });
  useEndSessionOnUnauthenticated(replays.error);
  let body;
  if (replays.isPending) body = <Loading label="Loading replays…" shape="rows" />;
  else if (replays.isError) body = <MonitoringLoadState error={replays.error} what="the replays" missing="App not found." onRetry={() => void replays.refetch()} retrying={replays.isFetching} />;
  else if (replays.data.replays.length === 0) {
    body = (
      <EmptyState title="No recorded sessions yet.">
        <p>Turn on session replay under Stability settings, with frames before errors on. Sessions are recorded from the next app start.</p>
      </EmptyState>
    );
  } else {
    body = (
      <div className="overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th className={th}>Recorded</th>
              <th className={`${th} text-right`}>Length</th>
              <th className={`${th} hidden sm:table-cell`}>Release</th>
              <th className={`${th} text-right`}>Errors</th>
            </tr>
          </thead>
          <tbody>
            {replays.data.replays.map((r) => {
              const at = formatRelative(r.lastSegmentTime);
              const first = r.firstSegmentTime ? timestampDate(r.firstSegmentTime).getTime() : 0;
              const last = r.lastSegmentTime ? timestampDate(r.lastSegmentTime).getTime() : 0;
              return (
                <tr key={r.sessionId} className="border-b last:border-0">
                  <td className="px-4 py-2.5">
                    <Link href={routes.appReplay(orgId, appId, r.sessionId)} className="underline-offset-4 hover:underline">
                      {at ? <time dateTime={at.iso} title={at.full}>{at.text}</time> : "Recorded session"}
                    </Link>
                    <span className="block text-xs text-muted-foreground sm:hidden">{r.appVersion ? `${r.appVersion} (${r.appBuild})` : ""}</span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-[13px] tabular-nums">{clock(last - first + 30_000)}</td>
                  <td className="hidden px-4 py-2.5 font-mono text-[13px] sm:table-cell">
                    {r.appVersion ? `${r.appVersion} (${r.appBuild}) · ${r.platform === "ios" ? "iOS" : "Android"}` : "—"}
                  </td>
                  <td className={`px-4 py-2.5 text-right tabular-nums ${r.errors > 0 ? "text-destructive" : "text-muted-foreground"}`}>{r.errors}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <PageHeader
        title="Replays"
        description="Sessions recorded as masked frames, newest first. Kept 14 days. Watching one needs the sensitive-data permission and is recorded in the audit log."
        actions={<StabilityNav orgId={orgId} appId={appId} current="replays" />}
      />
      {body}
    </div>
  );
}
