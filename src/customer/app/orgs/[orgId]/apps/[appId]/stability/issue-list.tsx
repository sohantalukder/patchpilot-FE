"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { Checkbox } from "@patchpilot/ui/components/checkbox";
import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { api } from "../../../../../api";
import { formatRelative } from "../../../../../dates";
import { listStyle } from "../../../../../list-styles";
import { routes } from "../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { orgKeys } from "../../../queries";
import { DataTable, Td, Th, Tr } from "../data-table";
import { DeviceText } from "./device-text";
import { countLabel, isRegressed, periods, platformName } from "./issue-rules";
import { IssueStateBadge, IssueStateButtons } from "./issue-state";
import { MonitoringLoadState } from "./monitoring-load-state";
import { Sparkline } from "./sparkline";

const pageSize = 50;

type Filters = { state: string; platform: string; appVersion: string; verifiedOnly: boolean; days: number };

const initial: Filters = { state: "unresolved", platform: "", appVersion: "", verifiedOnly: false, days: 14 };

/** The app's issues seen in the period, most recently seen first, with filters and bulk state changes. */
export function IssueList({ orgId, appId, canManage }: { orgId: string; appId: string; canManage: boolean }) {
  const [filters, setFilters] = useState(initial);
  const appVersion = useDebouncedValue(filters.appVersion.trim());
  const sent = { ...filters, appVersion };
  const pages = usePageTokens(JSON.stringify(sent));
  const [selected, setSelected] = useState<number[]>([]);
  const [changed, setChanged] = useState<number>();
  const list = useQuery({
    queryKey: [...orgKeys.issues(orgId, appId), sent, pages.token],
    queryFn: () =>
      api.monitoring.listIssues({
        organizationId: orgId,
        appId,
        days: sent.days,
        filter: { state: sent.state, platform: sent.platform, appVersion: sent.appVersion, verifiedOnly: sent.verifiedOnly },
        pageSize,
        pageToken: pages.token ?? "",
      }),
    placeholderData: keepPreviousData,
  });
  useEndSessionOnUnauthenticated(list.error);

  const set = (patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setSelected([]);
  };
  const filtered = JSON.stringify({ ...filters, appVersion: filters.appVersion.trim() }) !== JSON.stringify(initial);
  const issues = list.data?.issues ?? [];
  const toggle = (n: number, on: boolean) => setSelected((s) => (on ? [...s, n] : s.filter((x) => x !== n)));
  const allOnPage = issues.length > 0 && issues.every((i) => selected.includes(i.number));

  let body;
  if (list.isPending) {
    body = <Loading label="Loading issues…" />;
  } else if (list.isError) {
    body = <MonitoringLoadState error={list.error} what="the issues" missing="App not found." onRetry={() => void list.refetch()} retrying={list.isFetching} />;
  } else if (issues.length === 0 && filtered) {
    body = (
      <EmptyState title="No issues match these filters." action={<button type="button" className="text-sm font-medium underline" onClick={() => set(initial)}>Clear filters</button>}>
        Try another state, a longer period, or clear the app version.
      </EmptyState>
    );
  } else if (issues.length === 0) {
    body = (
      <EmptyState title="No issues yet.">
        Errors your app sends are grouped into issues here. Call sendTestError from Setup to see the first one arrive.
      </EmptyState>
    );
  } else {
    body = (
      <div aria-busy={list.isFetching} className="space-y-3">
        {canManage && selected.length > 0 ? (
          <div role="group" aria-label="Selected issues" className="flex flex-wrap items-center gap-2 rounded-xl border bg-card px-4 py-2.5">
            <span className="mr-auto text-sm tabular-nums">{countLabel(selected.length, "issue", "issues")} selected</span>
            <IssueStateButtons
              orgId={orgId}
              appId={appId}
              numbers={selected}
              onDone={(n) => {
                setChanged(n);
                setSelected([]);
              }}
            />
          </div>
        ) : null}
        <DataTable
          minWidth="56rem"
          head={
            <>
              {canManage ? (
                <Th className="w-10">
                  <Checkbox aria-label="Select every issue on this page" checked={allOnPage} onCheckedChange={(on) => setSelected(on === true ? issues.map((i) => i.number) : [])} />
                </Th>
              ) : null}
              <Th>Issue</Th>
              <Th>Platforms</Th>
              <Th>Trend</Th>
              <Th className="text-right">Events</Th>
              <Th className="text-right">Installations</Th>
              <Th>Last seen</Th>
            </>
          }
        >
          {issues.map((i) => {
            const last = formatRelative(i.lastSeenTime);
            return (
              <Tr key={i.number}>
                {canManage ? (
                  <Td className="align-top">
                    <Checkbox aria-label={`Select issue #${i.number}`} checked={selected.includes(i.number)} onCheckedChange={(on) => toggle(i.number, on === true)} />
                  </Td>
                ) : null}
                <Td className="max-w-md align-top whitespace-normal">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Link href={routes.appIssue(orgId, appId, i.number)} className="font-medium underline-offset-4 hover:underline">
                      <span className="font-mono text-[13px] text-muted-foreground">#{i.number}</span> <DeviceText>{i.type || "Error"}</DeviceText>
                    </Link>
                    {filters.state === "" ? <IssueStateBadge state={i.state} /> : null}
                    {isRegressed(i) ? <Badge variant="danger">Regressed</Badge> : null}
                    {i.unsymbolicated ? <Badge variant="neutral">Unsymbolicated</Badge> : null}
                    {i.overflow ? <Badge variant="warning">Over the new-issue cap</Badge> : null}
                  </div>
                  {i.message ? <DeviceText className="mt-0.5 line-clamp-2 block text-sm break-words">{i.message}</DeviceText> : null}
                  {i.culprit ? <DeviceText className="mt-0.5 block truncate font-mono text-xs text-muted-foreground">{i.culprit}</DeviceText> : null}
                </Td>
                <Td className="align-top text-muted-foreground">{i.platforms.map(platformName).join(", ")}</Td>
                <Td className="align-top">
                  <Sparkline daily={i.daily} />
                </Td>
                <Td className="text-right align-top font-mono text-[13px]">{Number(i.events).toLocaleString("en-US")}</Td>
                <Td className="text-right align-top font-mono text-[13px]">{Number(i.installations).toLocaleString("en-US")}</Td>
                <Td className="align-top text-muted-foreground">
                  {last ? (
                    <time dateTime={last.iso} title={last.full}>
                      {last.text}
                    </time>
                  ) : null}
                  <span className="block font-mono text-xs">
                    {i.firstAppVersion === i.lastAppVersion ? i.lastAppVersion : `${i.firstAppVersion} → ${i.lastAppVersion}`}
                  </span>
                </Td>
              </Tr>
            );
          })}
        </DataTable>
        <Pager page={pages.page} nextToken={list.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={list.isFetching} count={issues.length} pageSize={pageSize} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div role="group" aria-label="Filter issues" className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-xs font-medium text-muted-foreground">
          State
          <select className={listStyle.select} value={filters.state} onChange={(e) => set({ state: e.target.value })}>
            <option value="unresolved">Unresolved</option>
            <option value="resolved">Resolved</option>
            <option value="ignored">Ignored</option>
            <option value="">Any state</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-medium text-muted-foreground">
          Platform
          <select className={listStyle.select} value={filters.platform} onChange={(e) => set({ platform: e.target.value })}>
            <option value="">All platforms</option>
            <option value="android">Android</option>
            <option value="ios">iOS</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-medium text-muted-foreground">
          App version
          <input
            value={filters.appVersion}
            maxLength={64}
            onChange={(e) => set({ appVersion: e.target.value })}
            placeholder="e.g. 2.4.1"
            className="h-9 w-32 rounded-md border border-input bg-background px-2.5 text-sm text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          />
        </label>
        <label className="grid gap-1 text-xs font-medium text-muted-foreground">
          Period
          <select className={listStyle.select} value={filters.days} onChange={(e) => set({ days: Number(e.target.value) })}>
            {periods.map((d) => (
              <option key={d} value={d}>
                Last {d} days
              </option>
            ))}
          </select>
        </label>
        <label className="flex h-9 items-center gap-2 text-sm">
          <Checkbox checked={filters.verifiedOnly} onCheckedChange={(on) => set({ verifiedOnly: on === true })} />
          Verified only
        </label>
      </div>
      {changed !== undefined ? (
        <p role="status" className="text-sm text-muted-foreground">
          {countLabel(changed, "issue", "issues")} changed.
        </p>
      ) : null}
      {body}
    </div>
  );
}
