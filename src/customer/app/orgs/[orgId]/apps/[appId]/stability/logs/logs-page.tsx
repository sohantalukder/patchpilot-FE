"use client";

import { apiMessage, rpcCode } from "@patchpilot/api/errors";
import { Checkbox } from "@patchpilot/ui/components/checkbox";
import { MenuSelect } from "@patchpilot/ui/menu-select";
import { EmptyState, Loading, PageHeader } from "@patchpilot/ui/page";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { api } from "../../../../../../api";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { orgKeys } from "../../../../queries";
import { LogRows, logKeys } from "../log-rows";
import { MonitoringLoadState } from "../monitoring-load-state";
import { QuerySearchBox } from "../query-search-box";
import { StabilityNav } from "../stability-nav";

const pageSize = 50;
const periods = [1, 7, 14, 30] as const;
/** How often the live list asks again. */
const liveMs = 5000;

/** The page's state from its URL: the query (q) and the period in days. */
export function logStateFromUrl(search: string): { query: string; days: number } {
  const p = new URLSearchParams(search);
  const days = Number(p.get("days"));
  return { query: p.get("q") ?? "", days: (periods as readonly number[]).includes(days) ? days : 1 };
}

/**
 * Logs: the log lines the app's users' devices sent, newest first, with a search in the Issues query's syntax over
 * severity, logger, release, device, session, installation, attributes and the message. Live asks again every five
 * seconds while the first page shows.
 */
export function LogsPage({ orgId, appId }: { orgId: string; appId: string }) {
  const [state, setState] = useState(() => (typeof window === "undefined" ? { query: "", days: 1 } : logStateFromUrl(window.location.search)));
  const [live, setLive] = useState(false);
  const pages = usePageTokens(JSON.stringify(state));
  const retry = useQueryClient().getDefaultOptions().queries?.retry ?? 3;
  const logs = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "logs", state, pages.token],
    queryFn: () => api.monitoring.listLogs({ organizationId: orgId, appId, days: state.days, query: state.query, pageSize, pageToken: pages.token ?? "" }),
    placeholderData: keepPreviousData,
    refetchInterval: live && !pages.token ? liveMs : false,
    retry: (n, e) => rpcCode(e) !== "invalid_argument" && (typeof retry === "function" ? retry(n, e) : typeof retry === "number" ? n < retry : retry),
  });
  useEndSessionOnUnauthenticated(logs.error);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (state.query) p.set("q", state.query);
    else p.delete("q");
    if (state.days !== 1) p.set("days", String(state.days));
    else p.delete("days");
    const next = p.toString() ? `?${p}` : "";
    if (next !== window.location.search) window.history.replaceState(window.history.state, "", `${window.location.pathname}${next}${window.location.hash}`);
  }, [state]);

  const set = (patch: Partial<typeof state>) => setState((s) => ({ ...s, ...patch }));
  const badQuery = rpcCode(logs.error) === "invalid_argument" ? (apiMessage(logs.error) ?? "PatchPilot can't read this search.") : undefined;
  const list = logs.data?.logs ?? [];

  let body;
  if (logs.isPending) {
    body = <Loading label="Loading logs…" />;
  } else if (logs.isError && !badQuery) {
    body = <MonitoringLoadState error={logs.error} what="the logs" missing="App not found." onRetry={() => void logs.refetch()} retrying={logs.isFetching} />;
  } else if (list.length === 0) {
    body = badQuery ? null : state.query ? (
      <EmptyState title="No logs match this search." action={<button type="button" className="text-sm font-medium underline" onClick={() => set({ query: "" })}>Show every log</button>}>
        Try a longer period or fewer terms.
      </EmptyState>
    ) : (
      <EmptyState title="No logs in this period.">Log lines your app writes with the monitoring SDK appear here, redacted on the device.</EmptyState>
    );
  } else {
    body = (
      <div aria-busy={logs.isFetching} className="space-y-3">
        <div className="overflow-hidden rounded-md border bg-card">
          <LogRows orgId={orgId} appId={appId} logs={list} onSession={(id) => set({ query: `session:${id}` })} />
        </div>
        <Pager page={pages.page} nextToken={logs.data?.nextPageToken ?? ""} onPrevious={pages.previous} onNext={pages.next} busy={logs.isFetching} count={list.length} pageSize={pageSize} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Logs" description="Log lines from your app's users, newest first, redacted on the device before they're sent." actions={<StabilityNav orgId={orgId} appId={appId} current="logs" />} />
      <div role="group" aria-label="Search logs" className="flex flex-wrap items-start gap-2">
        <QuerySearchBox
          orgId={orgId}
          appId={appId}
          days={state.days}
          value={state.query}
          onChange={(query) => set({ query })}
          error={badQuery}
          keys={logKeys}
          label="Search logs"
          placeholder="Search or filter: severity:error logger:net release:4.2.0"
        />
        <MenuSelect
          label="Period"
          labelStyle="inline"
          value={String(state.days)}
          onValueChange={(v) => set({ days: Number(v) })}
          options={periods.map((d) => ({ value: String(d), label: d === 1 ? "Today" : `Last ${d} days` }))}
        />
        <label className="flex h-9 items-center gap-2 text-sm text-muted-foreground">
          <Checkbox checked={live} onCheckedChange={(on) => setLive(on === true)} />
          Live
        </label>
      </div>
      {live && pages.token ? <p className="text-sm text-muted-foreground">Live updates pause on later pages.</p> : null}
      {body}
    </div>
  );
}
