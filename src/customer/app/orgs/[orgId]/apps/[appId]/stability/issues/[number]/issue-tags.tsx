"use client";

import type { IssueTagValue } from "@patchpilot/api/customer";
import { EmptyState, Loading, Section, panelClass } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";

import { api } from "../../../../../../../api";
import { orgKeys } from "../../../../../queries";
import { DeviceText } from "../../device-text";
import { MonitoringLoadState } from "../../monitoring-load-state";
import { tagKeyLabel } from "../../issue-rules";

/** One dimension's top values, each with its share of the events that had the dimension. */
function TagCard({ label, values }: { label: string; values: IssueTagValue[] }) {
  const total = Number(values[0]?.total ?? 0n);
  return (
    <div className={panelClass}>
      <h3 className="border-b px-4 py-2.5 text-sm font-semibold">{label}</h3>
      <ul className="space-y-2 px-4 py-3">
        {values.map((v) => {
          const share = total > 0 ? Math.round((Number(v.events) / total) * 100) : 0;
          return (
            <li key={v.value} className="text-sm">
              <div className="flex items-baseline gap-2">
                <DeviceText className="min-w-0 truncate font-mono text-[13px]">{v.value}</DeviceText>
                <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">{share}%</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-muted" aria-hidden>
                <div className="h-1.5 rounded-full bg-primary" style={{ width: `${share}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Where an issue happens: the top values of each dimension over its kept events in the period (ListIssueTags). */
export function IssueTags({ orgId, appId, number, days }: { orgId: string; appId: string; number: number; days: number }) {
  const tags = useQuery({
    queryKey: [...orgKeys.issue(orgId, appId, number), "tags", days],
    queryFn: () => api.monitoring.listIssueTags({ organizationId: orgId, appId, number, days }),
  });
  const groups = new Map<string, IssueTagValue[]>();
  for (const v of tags.data?.values ?? []) groups.set(v.key, [...(groups.get(v.key) ?? []), v]);
  return (
    <Section id="tags" title="Where it happens" description={`Most common values over the kept events of the last ${days} days.`}>
      {tags.isPending ? (
        <Loading label="Loading where it happens…" shape="rows" />
      ) : tags.isError ? (
        <MonitoringLoadState error={tags.error} what="this issue's tags" missing="Issue not found." onRetry={() => void tags.refetch()} retrying={tags.isFetching} />
      ) : groups.size === 0 ? (
        <EmptyState title="No kept events in this period.">Counts above still include every event.</EmptyState>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[...groups].map(([key, values]) => (
            <TagCard key={key} label={tagKeyLabel(key)} values={values} />
          ))}
        </div>
      )}
    </Section>
  );
}
