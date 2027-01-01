"use client";

import { LoadError } from "@patchpilot/ui/load-error";
import { Loading } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { api } from "../../../../../../../api";
import { routes } from "../../../../../../../routes";
import { orgKeys } from "../../../../../queries";
import { LogRows } from "../../log-rows";
import { SectionCard } from "./event-sections";

/** The log lines of the event's session from 15 minutes before the error to a minute after, with a link to all of that session's lines. */
export function EventLogs({ orgId, appId, number, eventId }: { orgId: string; appId: string; number: number; eventId: string }) {
  const logs = useQuery({
    queryKey: [...orgKeys.issues(orgId, appId), number, "event-logs", eventId],
    queryFn: () => api.monitoring.listEventLogs({ organizationId: orgId, appId, number, eventId }),
  });
  const list = logs.data?.logs ?? [];
  const sessionId = list[0]?.sessionId ?? "";
  const all = `${routes.appLogs(orgId, appId)}?q=${encodeURIComponent(`session:${sessionId}`)}&days=7`;
  return (
    <SectionCard
      id="logs"
      title="Logs"
      meta={list.length ? `${list.length}${list.length === 200 ? "+" : ""} around the error` : undefined}
      tools={
        sessionId ? (
          <Link href={all} className="text-xs font-medium underline-offset-4 hover:underline">
            All of this session&apos;s logs
          </Link>
        ) : null
      }
    >
      {logs.isPending ? (
        <div className="p-4">
          <Loading label="Loading logs…" shape="text" />
        </div>
      ) : logs.isError ? (
        <div className="p-4">
          <LoadError what="the logs" onRetry={() => void logs.refetch()} retrying={logs.isFetching} />
        </div>
      ) : list.length === 0 ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">No log lines in this session from 15 minutes before the error to a minute after.</p>
      ) : (
        <LogRows orgId={orgId} appId={appId} logs={list} label="Logs around the error" />
      )}
    </SectionCard>
  );
}
