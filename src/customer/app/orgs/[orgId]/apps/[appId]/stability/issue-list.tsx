"use client";

import { apiMessage, rpcCode } from "@patchpilot/api/errors";
import { Badge } from "@patchpilot/ui/components/badge";
import { Checkbox } from "@patchpilot/ui/components/checkbox";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";

import { api } from "../../../../../api";
import { formatRelative } from "../../../../../dates";
import { routes } from "../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { orgKeys } from "../../../queries";
import { DataTable, Td, Th, Tr } from "../data-table";
import { DeviceText } from "./device-text";
import { IssuePageFilters, IssueToolbar, type IssueListState } from "./issue-filters";
import { addTerm, defaultViews, quoteValue } from "./issue-query";
import { countLabel, periods, priorityLabel } from "./issue-rules";
import { IssueAssigneeSelect, IssueMergeButton, IssueStateButtons, MarkReviewedButton, SubstatusBadge } from "./issue-state";
import { IssueViews } from "./issue-views";
import { MonitoringLoadState } from "./monitoring-load-state";
import { Sparkline } from "./sparkline";

const pageSize = 50;

const initial: IssueListState = { query: defaultViews[0]!.query, sort: defaultViews[0]!.sort, days: 14, channel: "", graph: "24h", verifiedOnly: false };

/** The list's state from the page URL (q, sort, days, channel, graph, verified), so a view can be linked to. */
export function stateFromUrl(search: string): IssueListState {
  const p = new URLSearchParams(search);
  const days = Number(p.get("days"));
  return {
    query: p.get("q") ?? initial.query,
    sort: p.get("sort") || initial.sort,
    days: (periods as readonly number[]).includes(days) ? days : initial.days,
    channel: p.get("channel") ?? "",
    graph: p.get("graph") === "period" ? "period" : "24h",
    verifiedOnly: p.get("verified") === "1",
  };
}

/** The page URL's search with the list's state in it, other parameters kept. */
export function urlWithState(search: string, s: IssueListState): string {
  const p = new URLSearchParams(search);
  const put = (k: string, v: string, fallback: string) => (v === fallback ? p.delete(k) : p.set(k, v));
  put("q", s.query, initial.query);
  put("sort", s.sort, initial.sort);
  put("days", String(s.days), String(initial.days));
  put("channel", s.channel, "");
  put("graph", s.graph, "24h");
  put("verified", s.verifiedOnly ? "1" : "", "");
  const out = p.toString();
  return out ? `?${out}` : "";
}

/** A square in the issue's level colour with its word for screen readers: fatal when unhandled, error when handled. */
function LevelMark({ handled }: { handled: boolean }) {
  const level = handled ? "Error" : "Fatal";
  return (
    <span title={`Level: ${level.toLowerCase()}`} className={`inline-block size-2 shrink-0 rounded-[2px] ${handled ? "bg-warning" : "bg-destructive"}`}>
      <span className="sr-only">{level}</span>
    </span>
  );
}

function initials(name: string): string {
  const parts = name.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

/**
 * The app's issues in Sentry's list layout with PatchPilot's look: page filters, view tabs, one search box taking the
 * Issues query (ADR-0043), and a row per issue with its level, the last 24 hours or the period as a graph, counts,
 * priority and assignee. Bulk actions appear once issues are selected.
 */
export function IssueList({ orgId, appId, canManage }: { orgId: string; appId: string; canManage: boolean }) {
  const [state, setState] = useState<IssueListState>(() => (typeof window === "undefined" ? initial : stateFromUrl(window.location.search)));
  const query = addTerm(state.query, state.channel ? `channel:${quoteValue(state.channel)}` : "");
  const pages = usePageTokens(JSON.stringify({ ...state, query }));
  const [selected, setSelected] = useState<number[]>([]);
  const [changed, setChanged] = useState<string>();
  const retry = useQueryClient().getDefaultOptions().queries?.retry ?? 3;
  const list = useQuery({
    queryKey: [...orgKeys.issues(orgId, appId), "list", query, state.sort, state.days, state.verifiedOnly, pages.token],
    queryFn: () =>
      api.monitoring.listIssues({
        organizationId: orgId,
        appId,
        days: state.days,
        filter: { query, sort: state.sort, verifiedOnly: state.verifiedOnly },
        pageSize,
        pageToken: pages.token ?? "",
      }),
    placeholderData: keepPreviousData,
    retry: (n, e) => rpcCode(e) !== "invalid_argument" && (typeof retry === "function" ? retry(n, e) : typeof retry === "number" ? n < retry : retry),
  });
  useEndSessionOnUnauthenticated(list.error);

  useEffect(() => {
    const next = urlWithState(window.location.search, state);
    if (next !== window.location.search) window.history.replaceState(window.history.state, "", `${window.location.pathname}${next}${window.location.hash}`);
  }, [state]);

  const set = (patch: Partial<IssueListState>) => {
    setState((s) => ({ ...s, ...patch }));
    setSelected([]);
    setChanged(undefined);
  };
  const badQuery = rpcCode(list.error) === "invalid_argument" ? (apiMessage(list.error) ?? "PatchPilot can't read this search.") : undefined;
  const issues = list.data?.issues ?? [];
  const toggle = (n: number, on: boolean) => setSelected((s) => (on ? [...s, n] : s.filter((x) => x !== n)));
  const allOnPage = issues.length > 0 && issues.every((i) => selected.includes(i.number));
  const done = (what: string) => (n: number) => {
    setChanged(`${countLabel(n, "issue", "issues")} ${what}.`);
    setSelected([]);
  };

  let body;
  if (list.isPending) {
    body = <Loading label="Loading issues…" />;
  } else if (list.isError && !badQuery) {
    body = <MonitoringLoadState error={list.error} what="the issues" missing="App not found." onRetry={() => void list.refetch()} retrying={list.isFetching} />;
  } else if (issues.length === 0 && (state.query.trim() || state.channel)) {
    body = badQuery ? null : (
      <EmptyState title="No issues match this search." action={<button type="button" className="text-sm font-medium underline" onClick={() => set({ query: "", channel: "" })}>Show every issue</button>}>
        Try another view, a longer period, or fewer terms.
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
          <div role="group" aria-label="Selected issues" className="flex flex-wrap items-center gap-2 rounded-md border bg-card px-4 py-2.5">
            <span className="mr-auto text-sm tabular-nums">{countLabel(selected.length, "issue", "issues")} selected</span>
            <MarkReviewedButton orgId={orgId} appId={appId} numbers={selected} onDone={done("marked reviewed")} />
            <IssueAssigneeSelect orgId={orgId} appId={appId} numbers={selected} onDone={() => setSelected([])} />
            <IssueMergeButton orgId={orgId} appId={appId} issues={issues.filter((i) => selected.includes(i.number))} onDone={done("changed")} />
            <IssueStateButtons orgId={orgId} appId={appId} numbers={selected} onDone={done("changed")} />
          </div>
        ) : null}
        <DataTable
          minWidth="60rem"
          head={
            <>
              {canManage ? (
                <Th className="w-10">
                  <Checkbox aria-label="Select every issue on this page" checked={allOnPage} onCheckedChange={(on) => setSelected(on === true ? issues.map((i) => i.number) : [])} />
                </Th>
              ) : null}
              <Th>Issue</Th>
              <Th className="w-28">{state.graph === "24h" ? "Last 24 hours" : `Last ${state.days} days`}</Th>
              <Th className="w-20 text-right">Events</Th>
              <Th className="w-28 text-right">Installations</Th>
              <Th className="w-28">Priority</Th>
              <Th className="w-40">Assignee</Th>
            </>
          }
        >
          {issues.map((i) => {
            const last = formatRelative(i.lastSeenTime);
            const age = formatRelative(i.firstSeenTime);
            return (
              <Tr key={i.number}>
                {canManage ? (
                  <Td className="align-top">
                    <Checkbox aria-label={`Select issue #${i.number}`} checked={selected.includes(i.number)} onCheckedChange={(on) => toggle(i.number, on === true)} />
                  </Td>
                ) : null}
                <Td className="max-w-xl min-w-0 align-top whitespace-normal">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                    <LevelMark handled={i.handled} />
                    <Link href={routes.appIssue(orgId, appId, i.number)} className="font-semibold underline-offset-4 hover:underline">
                      <DeviceText>{i.type || "Error"}</DeviceText>
                    </Link>
                    {i.culprit ? <DeviceText className="min-w-0 truncate font-mono text-xs text-muted-foreground">{i.culprit}</DeviceText> : null}
                  </div>
                  {i.message ? <DeviceText className="mt-0.5 line-clamp-1 text-sm break-all">{i.message}</DeviceText> : null}
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <span className="font-mono">#{i.number}</span>
                    {i.handled ? null : <Badge variant="danger">Unhandled</Badge>}
                    <SubstatusBadge issue={i} />
                    {i.forReview ? <Badge variant="info">For review</Badge> : null}
                    {i.state !== "unresolved" ? <Badge variant="neutral">{i.state === "resolved" ? "Resolved" : "Ignored"}</Badge> : null}
                    {i.unsymbolicated ? <Badge variant="neutral">Unsymbolicated</Badge> : null}
                    {i.overflow ? <Badge variant="warning">Over the new-issue cap</Badge> : null}
                    {last ? (
                      <span>
                        <time dateTime={last.iso} title={last.full}>
                          {last.text}
                        </time>
                        {age ? (
                          <>
                            {" · "}
                            <time dateTime={age.iso} title={`First seen ${age.full}`}>
                              first {age.text}
                            </time>
                          </>
                        ) : null}
                      </span>
                    ) : null}
                    <span className="font-mono">{i.firstAppVersion === i.lastAppVersion ? i.lastAppVersion : `${i.firstAppVersion} → ${i.lastAppVersion}`}</span>
                  </div>
                </Td>
                <Td className="align-top">{state.graph === "24h" ? <Sparkline daily={i.hourly} unit="hours" /> : <Sparkline daily={i.daily} />}</Td>
                <Td className="text-right align-top font-mono text-[13px]">{Number(i.events).toLocaleString("en-US")}</Td>
                <Td className="text-right align-top font-mono text-[13px]">{Number(i.installations).toLocaleString("en-US")}</Td>
                <Td className="align-top">
                  <Badge variant={priorityLabel(i.priority).tone}>{priorityLabel(i.priority).label}</Badge>
                </Td>
                <Td className="align-top text-sm">
                  {i.assigneeId ? (
                    <span className="flex min-w-0 items-center gap-2">
                      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold">
                        {initials(i.assigneeName || "?")}
                      </span>
                      <span className="truncate">{i.assigneeName || "A former member"}</span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Nobody</span>
                  )}
                </Td>
              </Tr>
            );
          })}
        </DataTable>
        <Pager page={pages.page} nextToken={list.data?.nextPageToken ?? ""} onPrevious={pages.previous} onNext={pages.next} busy={list.isFetching} count={issues.length} pageSize={pageSize} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <IssuePageFilters orgId={orgId} appId={appId} state={state} onChange={set} />
      <IssueViews orgId={orgId} appId={appId} query={state.query} sort={state.sort} days={state.days} onSelect={(v) => set({ query: v.query, sort: v.sort, ...(v.days ? { days: v.days } : {}) })} />
      <IssueToolbar orgId={orgId} appId={appId} state={state} onChange={set} error={badQuery} />
      {changed ? (
        <p role="status" className="text-sm text-muted-foreground">
          {changed}
        </p>
      ) : null}
      {body}
    </div>
  );
}
