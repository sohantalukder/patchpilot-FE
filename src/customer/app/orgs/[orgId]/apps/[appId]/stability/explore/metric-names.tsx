"use client";

import { useQuery } from "@tanstack/react-query";

import { api } from "../../../../../../api";
import { DeviceText } from "../device-text";
import { orgKeys } from "../../../../queries";

/** The query that picks one metric: name:<name>, keeping the rest of the query's terms. */
export function withMetric(query: string, name: string): string {
  const rest = query
    .split(/\s+/)
    .filter((t) => t && !t.startsWith("name:"))
    .join(" ");
  return rest ? `name:${name} ${rest}` : `name:${name}`;
}

/**
 * The custom metrics the app sent in the last 30 days (ADR-0053), newest first; picking one filters Explore to it. Names
 * are device input, shown as text.
 */
export function MetricNames({ orgId, appId, query, onPick }: { orgId: string; appId: string; query: string; onPick: (query: string) => void }) {
  const names = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "metric-names"],
    queryFn: () => api.monitoring.listMetricNames({ organizationId: orgId, appId }),
  });
  if (names.isPending || names.isError) return null;
  const list = names.data.metrics;
  if (list.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No metrics yet. Send them from the app with <code>increment</code>, <code>distribution</code> or <code>gauge</code>.
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Metrics this app sent">
      {list.slice(0, 30).map((m) => {
        const on = query.split(/\s+/).includes(`name:${m.name}`);
        return (
          <button
            key={`${m.name}-${m.type}-${m.unit}`}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(withMetric(query, m.name))}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs ${on ? "border-primary bg-primary/10" : "hover:bg-accent"}`}
          >
            <DeviceText className="font-mono">{m.name}</DeviceText>
            <span className="text-muted-foreground">
              {m.type}
              {m.unit ? ` · ${m.unit}` : ""}
            </span>
          </button>
        );
      })}
    </div>
  );
}
