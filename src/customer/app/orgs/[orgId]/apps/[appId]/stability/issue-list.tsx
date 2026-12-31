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
import { routes } from "../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { orgKeys } from "../../../queries";
import { DataTable, Td, Th, Tr } from "../data-table";
import { DeviceText } from "./device-text";
import { countLabel, platformName } from "./issue-rules";
import { IssueAssigneeSelect, IssueMergeButton, IssuePriorityBadge, IssueStateBadge, IssueStateButtons, SubstatusBadge } from "./issue-state";
import { MonitoringLoadState } from "./monitoring-load-state";
import { IssueFilterBar } from "./issue-filters";
import { Sparkline } from "./sparkline";

const pageSize = 50;


type Filters = { bookmarkedOnly: boolean; search: string; sort: string; state: string; priority: string; substatus: string; assignee: string; platform: string; appVersion: string; verifiedOnly: boolean; days: number };

const initial: Filters = { bookmarkedOnly: false, search: "", sort: "last_seen", state: "unresolved", priority: "", substatus: "", assignee: "", platform: "", appVersion: "", verifiedOnly: false, days: 14 };

/** The app's issues seen in the period, most recently seen first, with filters and bulk state changes. */
export function IssueList({ orgId, appId, canManage }: { orgId: string; appId: string; canManage: boolean }) {
  const [filters, setFilters] = useState(initial);
  const appVersion = useDebouncedValue(filters.appVersion.trim());
  const search = useDebouncedValue(filters.search.trim());
  const sent = { ...filters, appVersion, search };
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
        filter: {
          state: sent.state,
          priority: sent.priority,
          substatus: sent.substatus,
          assignee: sent.assignee,
          platform: sent.platform,
          appVersion: sent.appVersion,
          verifiedOnly: sent.verifiedOnly,
          search: sent.search,
          sort: sent.sort,
          bookmarkedOnly: sent.bookmarkedOnly,
        },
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
            <IssueAssigneeSelect orgId={orgId} appId={appId} numbers={selected} onDone={() => setSelected([])} />
            <IssueMergeButton
              orgId={orgId}
              appId={appId}
              issues={issues.filter((i) => selected.includes(i.number))}
              onDone={(n) => {
                setChanged(n);
                setSelected([]);
              }}
            />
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
                    {i.priority !== "medium" ? <IssuePriorityBadge priority={i.priority} /> : null}
                    <SubstatusBadge issue={i} />
                    {i.unsymbolicated ? <Badge variant="neutral">Unsymbolicated</Badge> : null}
                    {i.overflow ? <Badge variant="warning">Over the new-issue cap</Badge> : null}
                  </div>
                  {i.message ? <DeviceText className="mt-0.5 line-clamp-2 block text-sm break-words">{i.message}</DeviceText> : null}
                  {i.culprit ? <DeviceText className="mt-0.5 block truncate font-mono text-xs text-muted-foreground">{i.culprit}</DeviceText> : null}
                  {i.assigneeId ? <span className="mt-0.5 block text-xs text-muted-foreground">Assigned to {i.assigneeName || "a former member"}</span> : null}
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
      <IssueFilterBar orgId={orgId} appId={appId} filters={filters} onChange={set} />
      {changed !== undefined ? (
        <p role="status" className="text-sm text-muted-foreground">
          {countLabel(changed, "issue", "issues")} changed.
        </p>
      ) : null}
      {body}
    </div>
  );
}
