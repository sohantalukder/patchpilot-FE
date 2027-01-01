"use client";

import { apiMessage } from "@patchpilot/api/errors";
import type { DashboardWidget } from "@patchpilot/api/customer";
import { BarList, LineChart } from "@patchpilot/ui/charts";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { api } from "../../../../../../api";
import { orgKeys } from "../../../../queries";
import { DeviceText } from "../device-text";
import { addTerm } from "../issue-query";
import { datasetOf, formatValue, type ExploreState } from "../explore/explore-fields";
import { bucketLabel, exploreSeries, groupName } from "../explore/explore-results";

/** The Explore query a widget runs: its own query plus the page's filter terms, over the page's period capped to what its dataset keeps; a number is never grouped. */
export function widgetSpec(w: Pick<DashboardWidget, "dataset" | "measure" | "groupBy" | "query" | "kind">, days: number, filter: string): ExploreState {
  return {
    dataset: w.dataset,
    measure: w.measure,
    groupBy: w.kind === "number" ? "" : w.groupBy,
    query: addTerm(w.query, filter),
    days: Math.min(days, datasetOf(w.dataset).maxDays),
  };
}

const span: Record<number, string> = { 1: "lg:col-span-1", 2: "lg:col-span-2", 4: "lg:col-span-4" };

/**
 * One dashboard widget: its title, what it measures, and the result drawn as a number, a line of the top groups over
 * time, bars of the top 10 or a table of the top 50. It runs its own query, so a failed widget fails alone.
 */
export function DashboardWidgetCard({ orgId, appId, widget, days, filter, tools }: {
  orgId: string;
  appId: string;
  widget: Pick<DashboardWidget, "id" | "title" | "kind" | "width" | "dataset" | "measure" | "groupBy" | "query">;
  days: number;
  filter: string;
  tools?: ReactNode;
}) {
  const spec = widgetSpec(widget, days, filter);
  const dataset = datasetOf(spec.dataset);
  const measure = dataset.measures.find((m) => m.value === spec.measure)?.label ?? spec.measure;
  const result = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "explore", spec],
    queryFn: () => api.monitoring.runExplore({ organizationId: orgId, appId, spec }),
  });
  const groups = result.data?.groups ?? [];
  const fmt = (v: number) => formatValue(spec.measure, v, spec.dataset);
  const grouped = spec.groupBy !== "";

  let body: ReactNode;
  if (result.isPending) {
    body = <div className="h-16 animate-pulse rounded bg-muted/50 motion-reduce:animate-none" aria-label="Loading" />;
  } else if (result.isError) {
    body = (
      <p role="alert" className="text-sm text-destructive">
        {apiMessage(result.error) ?? "This widget couldn't load."}
      </p>
    );
  } else if (groups.length === 0) {
    body = <p className="text-sm text-muted-foreground">No {dataset.rows} in this period.</p>;
  } else if (widget.kind === "number") {
    const g = groups[0]!;
    body = (
      <div>
        <p className="font-heading text-3xl font-semibold tabular-nums">{fmt(g.value)}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {spec.measure === "count" ? dataset.rows : `${measure.toLowerCase()} · ${Number(g.rows).toLocaleString("en-US")} ${dataset.rows}`}
        </p>
      </div>
    );
  } else if (widget.kind === "line") {
    const { buckets, series } = exploreSeries(spec, result.data.interval, groups, result.data.points);
    body = <LineChart days={buckets} series={series} label={widget.title} format={fmt} labelOf={bucketLabel} partial />;
  } else if (widget.kind === "bar") {
    body = <BarList label={widget.title} rows={groups.slice(0, 10).map((g) => ({ key: g.group || "-", label: <DeviceText>{groupName(g.group, grouped)}</DeviceText>, value: g.value }))} format={fmt} />;
  } else {
    body = (
      <table className="w-full text-sm">
        <tbody>
          {groups.map((g) => (
            <tr key={g.group} className="border-t first:border-t-0">
              <td className="max-w-0 truncate py-1.5 pr-3 font-mono text-[13px]">
                <DeviceText>{groupName(g.group, grouped)}</DeviceText>
              </td>
              <td className="py-1.5 text-right font-mono text-[13px] whitespace-nowrap">{fmt(g.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <section aria-label={widget.title} className={`flex min-w-0 flex-col gap-3 rounded-md border bg-card p-4 ${span[widget.width] ?? ""} ${widget.width > 1 ? "sm:col-span-2" : ""}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-sm font-semibold">{widget.title}</h2>
        <span className="text-xs text-muted-foreground">
          {dataset.label}
          {widget.kind === "number" ? "" : ` · ${measure}`}
        </span>
      </div>
      <div aria-busy={result.isFetching}>{body}</div>
      {tools ? <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t pt-2">{tools}</div> : null}
    </section>
  );
}
