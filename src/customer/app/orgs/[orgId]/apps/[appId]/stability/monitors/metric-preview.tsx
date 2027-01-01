"use client";

import { apiMessage } from "@patchpilot/api/errors";
import { LineChart, type LineSeries } from "@patchpilot/ui/charts";
import { useQuery } from "@tanstack/react-query";

import { api } from "../../../../../../api";
import { orgKeys } from "../../../../queries";
import { datasetOf, formatValue } from "../explore/explore-fields";
import { bucketLabel, exploreSeries } from "../explore/explore-results";
import { measureLabel } from "./monitor-rules";

/** The levels drawn as dashed lines across the whole chart. */
export function levelSeries(n: number, levels: { critical?: number; warning?: number }): LineSeries[] {
  const out: LineSeries[] = [];
  if (levels.warning !== undefined) out.push({ key: "warning", label: "Warning level", values: Array(n).fill(levels.warning), color: "var(--warning)", dashed: true });
  if (levels.critical !== undefined) out.push({ key: "critical", label: "Critical level", values: Array(n).fill(levels.critical), color: "var(--destructive)", dashed: true });
  return out;
}

/**
 * A number monitor's measure per hour over the last 2 days, from Explore, with its warning and critical levels as
 * dashed lines: what the monitor would have seen. Hours with no rows are gaps.
 */
export function MetricPreview({ orgId, appId, dataset, measure, query, critical, warning }: {
  orgId: string;
  appId: string;
  dataset: string;
  measure: string;
  query: string;
  critical?: number;
  warning?: number;
}) {
  const spec = { dataset, measure, groupBy: "", query, days: 2 };
  const result = useQuery({ queryKey: [...orgKeys.app(orgId, appId), "explore", spec], queryFn: () => api.monitoring.runExplore({ organizationId: orgId, appId, spec }) });
  const label = `${measureLabel(dataset, measure)}, last 2 days`;
  if (result.isPending) return <div className="h-44 animate-pulse rounded bg-muted/50 motion-reduce:animate-none" aria-label="Loading the chart" />;
  if (result.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {apiMessage(result.error) ?? "The chart couldn't load."}
      </p>
    );
  }
  const { buckets, series } = exploreSeries(spec, result.data.interval, result.data.groups, result.data.points);
  if (series.length === 0) return <p className="text-sm text-muted-foreground">No {datasetOf(dataset).rows} in the last 2 days yet.</p>;
  const lines: LineSeries[] = [{ ...series[0]!, label: measureLabel(dataset, measure) }, ...levelSeries(buckets.length, { critical, warning })];
  return <LineChart days={buckets} series={lines} label={label} format={(v) => formatValue(measure, v, dataset)} labelOf={bucketLabel} partial />;
}
