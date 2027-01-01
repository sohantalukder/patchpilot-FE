"use client";

import { apiMessage, rpcCode } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Popover, PopoverContent, PopoverTrigger } from "@patchpilot/ui/components/popover";
import { MenuSelect } from "@patchpilot/ui/menu-select";
import { EmptyState, Loading, PageHeader } from "@patchpilot/ui/page";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { actionErrorMessage } from "../../../../../../action-error";
import { api } from "../../../../../../api";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { orgKeys } from "../../../../queries";
import { MonitoringLoadState } from "../monitoring-load-state";
import { QuerySearchBox } from "../query-search-box";
import { StabilityNav } from "../stability-nav";
import { datasetOf, datasets, defaultSpec, periodsOf, type ExploreState } from "./explore-fields";
import { AddToDashboard } from "./add-to-dashboard";
import { ExploreResults } from "./explore-results";
import { MetricNames } from "./metric-names";

/** The page's query from its URL (d, m, g, q, days), falling back to the dataset's default for anything unknown. */
export function exploreFromUrl(search: string): ExploreState {
  const p = new URLSearchParams(search);
  const d = datasetOf(p.get("d") ?? "errors");
  const base = defaultSpec(d.id);
  const days = Number(p.get("days"));
  const measure = p.get("m") ?? "";
  return {
    dataset: d.id,
    measure: d.measures.some((m) => m.value === measure) ? measure : base.measure,
    groupBy: p.get("g") ?? "",
    query: p.get("q") ?? "",
    days: periodsOf(d).includes(days) ? days : base.days,
  };
}

/** The page URL's search with the query in it, other parameters kept. */
export function exploreToUrl(search: string, s: ExploreState): string {
  const p = new URLSearchParams(search);
  const put = (k: string, v: string) => (v ? p.set(k, v) : p.delete(k));
  put("d", s.dataset === "errors" ? "" : s.dataset);
  put("m", s.measure === "count" ? "" : s.measure);
  put("g", s.groupBy);
  put("q", s.query);
  put("days", s.days === 7 ? "" : String(s.days));
  const out = p.toString();
  return out ? `?${out}` : "";
}

/** The caller's saved queries: open one, delete one, or save the current query under a name. */
function SavedQueries({ orgId, appId, spec, onOpen }: { orgId: string; appId: string; spec: ExploreState; onOpen: (s: ExploreState) => void }) {
  const client = useQueryClient();
  const key = [...orgKeys.app(orgId, appId), "explore-queries"] as const;
  const saved = useQuery({ queryKey: key, queryFn: () => api.monitoring.listExploreQueries({ organizationId: orgId, appId }) });
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const nameId = useId();
  const save = useMutation({
    mutationFn: (n: string) => api.monitoring.saveExploreQuery({ organizationId: orgId, appId, name: n, spec }),
    onSuccess: () => {
      setName("");
      setSaving(false);
      void client.invalidateQueries({ queryKey: key });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.monitoring.deleteExploreQuery({ organizationId: orgId, appId, id }),
    onSuccess: () => void client.invalidateQueries({ queryKey: key }),
  });
  const list = saved.data?.queries ?? [];
  return (
    <div className="flex flex-wrap gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger className={buttonClass.secondary}>Saved queries{list.length ? ` (${list.length})` : ""}</PopoverTrigger>
        <PopoverContent align="end" className="w-80 p-0">
          {list.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">None yet. Save a query you come back to.</p>
          ) : (
            <ul className="max-h-72 overflow-y-auto py-1">
              {list.map((q) => (
                <li key={q.id} className="flex items-center gap-1 px-1">
                  <button
                    type="button"
                    className="min-w-0 flex-1 truncate rounded-sm px-3 py-1.5 text-left text-sm hover:bg-accent"
                    onClick={() => {
                      const s = q.spec;
                      if (s) onOpen({ dataset: s.dataset, measure: s.measure, groupBy: s.groupBy, query: s.query, days: s.days });
                      setOpen(false);
                    }}
                  >
                    {q.name}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete saved query ${q.name}`}
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(q.id)}
                    className="grid size-8 place-items-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <Trash2 aria-hidden className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {remove.isError ? (
            <p role="alert" className="px-4 pb-3 text-sm text-destructive">
              {actionErrorMessage(remove.error)}
            </p>
          ) : null}
        </PopoverContent>
      </Popover>
      <Popover open={saving} onOpenChange={setSaving}>
        <PopoverTrigger className={buttonClass.primary}>Save query</PopoverTrigger>
        <PopoverContent align="end" className="w-80">
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) save.mutate(name.trim());
            }}
          >
            <label htmlFor={nameId} className="grid gap-1 text-xs font-medium text-muted-foreground">
              Name
              <input
                id={nameId}
                value={name}
                maxLength={64}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Slow checkout calls"
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground"
              />
            </label>
            <button type="submit" className={buttonClass.primary} disabled={save.isPending || !name.trim()}>
              Save query
            </button>
            {save.isError ? (
              <p role="alert" className="text-sm text-destructive">
                {actionErrorMessage(save.error, { aborted: "You keep at most 20 saved queries per app; delete one first." })}
              </p>
            ) : null}
          </form>
        </PopoverContent>
      </Popover>
    </div>
  );
}

/**
 * Explore (ADR-0046): pick a dataset, what to measure and a field to group by, filter with the search syntax, and
 * read a chart over time with a table of the top groups under it. The query lives in the page URL and can be saved.
 */
export function ExplorePage({ orgId, appId }: { orgId: string; appId: string }) {
  const [spec, setSpec] = useState<ExploreState>(() => (typeof window === "undefined" ? defaultSpec("errors") : exploreFromUrl(window.location.search)));
  const [tag, setTag] = useState("");
  const dataset = datasetOf(spec.dataset);
  const retry = useQueryClient().getDefaultOptions().queries?.retry ?? 3;
  const result = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "explore", spec],
    queryFn: () => api.monitoring.runExplore({ organizationId: orgId, appId, spec }),
    placeholderData: keepPreviousData,
    retry: (n, e) => rpcCode(e) !== "invalid_argument" && (typeof retry === "function" ? retry(n, e) : typeof retry === "number" ? n < retry : retry),
  });
  useEndSessionOnUnauthenticated(result.error);

  useEffect(() => {
    const next = exploreToUrl(window.location.search, spec);
    if (next !== window.location.search) window.history.replaceState(window.history.state, "", `${window.location.pathname}${next}${window.location.hash}`);
  }, [spec]);

  const set = (patch: Partial<ExploreState>) => setSpec((s) => ({ ...s, ...patch }));
  const refused = rpcCode(result.error) === "invalid_argument" ? (apiMessage(result.error) ?? "PatchPilot can't run this query.") : undefined;
  const customGroup = dataset.open && spec.groupBy.startsWith(dataset.open) ? spec.groupBy : "";
  const groupOptions = [{ value: "", label: "Nothing" }, ...dataset.groups, ...(customGroup ? [{ value: customGroup, label: customGroup }] : [])];

  let body;
  if (result.isPending) {
    body = <Loading label="Running the query…" />;
  } else if (result.isError && !refused) {
    body = <MonitoringLoadState error={result.error} what="the results" missing="App not found." onRetry={() => void result.refetch()} retrying={result.isFetching} />;
  } else if (!result.data || result.data.groups.length === 0) {
    body = refused ? null : (
      <EmptyState title={`No ${dataset.rows} in this period.`}>
        {spec.query ? "Try fewer filters or a longer period." : `Kept ${dataset.rows} from your app appear here.`}
      </EmptyState>
    );
  } else {
    body = (
      <div aria-busy={result.isFetching}>
        <ExploreResults spec={spec} dataset={dataset} interval={result.data.interval} groups={result.data.groups} points={result.data.points} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Explore" description="Count, time and compare your app's errors, logs, spans, metrics and sessions." actions={<StabilityNav orgId={orgId} appId={appId} current="explore" />} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <nav aria-label="Dataset" className="flex gap-1 overflow-x-auto border-b">
          {datasets.map((d) => {
            const on = d.id === spec.dataset;
            return (
              <button
                key={d.id}
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => {
                  setSpec(defaultSpec(d.id));
                  setTag("");
                }}
                className={`h-9 border-b-2 px-3 text-sm whitespace-nowrap ${on ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                {d.label}
              </button>
            );
          })}
        </nav>
        <div className="flex flex-wrap gap-2">
          <AddToDashboard orgId={orgId} appId={appId} spec={spec} />
          <SavedQueries orgId={orgId} appId={appId} spec={spec} onOpen={setSpec} />
        </div>
      </div>
      <div role="group" aria-label="Query" className="flex flex-wrap items-start gap-2">
        <MenuSelect label="Visualize" labelStyle="inline" value={spec.measure} onValueChange={(v) => set({ measure: v })} options={dataset.measures} triggerClassName="min-w-40" />
        <MenuSelect label="Group by" labelStyle="inline" value={spec.groupBy} onValueChange={(v) => set({ groupBy: v })} options={groupOptions} triggerClassName="min-w-36" />
        {dataset.open ? (
          <form
            className="flex items-center gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              if (tag.trim()) set({ groupBy: `${dataset.open}${tag.trim()}` });
            }}
          >
            <input
              aria-label={dataset.open === "tag:" ? "Group by a tag key" : "Group by an attribute key"}
              value={tag}
              maxLength={64}
              onChange={(e) => setTag(e.target.value)}
              placeholder={dataset.open === "tag:" ? "or a tag key" : "or an attribute key"}
              className="h-9 w-36 rounded-md border border-input bg-background px-2.5 text-sm"
            />
          </form>
        ) : null}
        <MenuSelect
          label="Period"
          labelStyle="inline"
          value={String(spec.days)}
          onValueChange={(v) => set({ days: Number(v) })}
          options={periodsOf(dataset).map((d) => ({ value: String(d), label: d === 1 ? "Today" : `Last ${d} days` }))}
        />
        <QuerySearchBox
          orgId={orgId}
          appId={appId}
          days={spec.days}
          value={spec.query}
          onChange={(query) => set({ query })}
          error={refused}
          keys={dataset.keys}
          remote={spec.dataset === "errors"}
          label={`Filter ${dataset.rows}`}
          placeholder={`Filter: ${dataset.keys
            .slice(0, 3)
            .map((k) => `${k.key}:`)
            .join(" ")}`}
        />
      </div>
      {spec.dataset === "metrics" ? <MetricNames orgId={orgId} appId={appId} query={spec.query} onPick={(query) => set({ query })} /> : null}
      {body}
    </div>
  );
}
