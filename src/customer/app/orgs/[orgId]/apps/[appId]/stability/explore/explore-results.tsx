"use client";

import { timestampDate } from "@bufbuild/protobuf/wkt";
import type { ExploreGroup, ExplorePoint } from "@patchpilot/api/customer";
import { dayLabel, LineChart } from "@patchpilot/ui/charts";

import { DeviceText } from "../device-text";
import { bucketsOf, formatValue, type ExploreDataset, type ExploreState } from "./explore-fields";

const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

/** A group's name as shown: "All" when not grouped, "(none)" for rows without the field. */
export function groupName(group: string, grouped: boolean): string {
  return !grouped ? "All" : group === "" ? "(none)" : group;
}

/** An hour key ("2027-01-01T06:00") or a day key as an axis label. */
export function bucketLabel(key: string): string {
  return key.length > 10 ? `${dayLabel(key.slice(0, 10))}, ${key.slice(11)}` : dayLabel(key);
}

/**
 * The chart of an Explore result: the period's buckets and a line per top group (at most five), empty buckets 0 for
 * counts and a gap for durations and rates.
 */
export function exploreSeries(spec: ExploreState, interval: string, groups: ExploreGroup[], points: ExplorePoint[], now?: Date) {
  const grouped = spec.groupBy !== "";
  const buckets = bucketsOf(spec.days, interval, now);
  const zero = spec.measure === "count" || spec.measure === "installations";
  const top = groups.slice(0, 5).map((g) => g.group);
  const series = top.map((group, i) => {
    const byKey = new Map(points.filter((p) => p.group === group && p.time).map((p) => [timestampDate(p.time!).toISOString().slice(0, interval === "hour" ? 16 : 10), p.value]));
    return { key: group || "-", label: groupName(group, grouped), color: colors[i]!, values: buckets.map((b) => byKey.get(b) ?? (zero ? 0 : undefined)) };
  });
  return { buckets, series, swatch: new Map(top.map((g, i) => [g, colors[i]!])) };
}

/**
 * An Explore result: a line per top group over the period's buckets (empty buckets are 0 for counts and a gap for
 * durations and rates), then a table of the top 50 groups with their value, rows and share of rows.
 */
export function ExploreResults({ spec, dataset, interval, groups, points, now }: {
  spec: ExploreState;
  dataset: ExploreDataset;
  interval: string;
  groups: ExploreGroup[];
  points: ExplorePoint[];
  now?: Date;
}) {
  const grouped = spec.groupBy !== "";
  const measure = dataset.measures.find((m) => m.value === spec.measure)?.label ?? spec.measure;
  const groupLabel = dataset.groups.find((g) => g.value === spec.groupBy)?.label ?? spec.groupBy;
  const { buckets, series, swatch } = exploreSeries(spec, interval, groups, points, now);
  const allRows = groups.reduce((n, g) => n + Number(g.rows), 0);

  return (
    <div className="space-y-4">
      <section aria-label="Chart" className="rounded-md border bg-card p-4">
        <p className="mb-2 text-xs text-muted-foreground">
          {measure} per {interval}
          {grouped ? `, top ${series.length} by ${groupLabel.toLowerCase()}` : ""}
        </p>
        <LineChart days={buckets} series={series} label={`${measure} per ${interval}`} format={(v) => formatValue(spec.measure, v, spec.dataset)} labelOf={bucketLabel} partial />
      </section>
      <section aria-label="Results" className="overflow-x-auto rounded-md border bg-card">
        <table className="w-full min-w-[36rem] text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
              <th className="px-4 py-2 font-semibold">{grouped ? groupLabel : "Group"}</th>
              <th className="px-4 py-2 text-right font-semibold">{measure}</th>
              <th className="px-4 py-2 text-right font-semibold capitalize">{dataset.rows}</th>
              <th className="w-1/4 px-4 py-2 font-semibold">Share of {dataset.rows}</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => {
              const share = allRows ? (Number(g.rows) / allRows) * 100 : 0;
              return (
                <tr key={g.group} className="border-t">
                  <td className="max-w-md px-4 py-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span aria-hidden className="size-2 shrink-0 rounded-[2px]" style={{ background: swatch.get(g.group) ?? "var(--border)" }} />
                      <DeviceText className="truncate font-mono text-[13px]">{groupName(g.group, grouped)}</DeviceText>
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-[13px]">{formatValue(spec.measure, g.value, spec.dataset)}</td>
                  <td className="px-4 py-2 text-right font-mono text-[13px]">{Number(g.rows).toLocaleString("en-US")}</td>
                  <td className="px-4 py-2">
                    <span className="flex items-center gap-2">
                      <span className="h-1.5 flex-1 rounded-full bg-muted">
                        <span className="block h-1.5 rounded-full bg-muted-foreground/50" style={{ width: `${share}%` }} />
                      </span>
                      <span className="w-12 text-right font-mono text-xs text-muted-foreground">{share.toFixed(1)}%</span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="border-t px-4 py-2 text-xs text-muted-foreground">
          {grouped ? `Top ${groups.length} groups by value. ` : ""}Over the last {spec.days === 1 ? "day" : `${spec.days} days`} of kept {dataset.rows}
          {spec.dataset === "errors" ? "; sampling and caps thin kept errors, so counts can be lower than on Issues" : ""}.
        </p>
      </section>
    </div>
  );
}
