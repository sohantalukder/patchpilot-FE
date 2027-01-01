"use client";

import { Checkbox } from "@patchpilot/ui/components/checkbox";
import { MenuSelect } from "@patchpilot/ui/menu-select";
import { useQuery } from "@tanstack/react-query";

import { api } from "../../../../../api";
import { orgKeys } from "../../../queries";
import { periods } from "./issue-rules";
import { queryKeys } from "./issue-query";
import { QuerySearchBox } from "./query-search-box";

/** Everything the Issues list asks for, as the URL keeps it. */
export type IssueListState = { query: string; sort: string; days: number; channel: string; graph: "24h" | "period"; verifiedOnly: boolean };

const sortOptions = [
  { value: "last_seen", label: "Last seen" },
  { value: "first_seen", label: "First seen" },
  { value: "events", label: "Most events" },
  { value: "installations", label: "Most installations" },
  { value: "priority", label: "Priority" },
];

/**
 * The filters that frame the whole list, Sentry's page filters: the release channel (from the channels the app's
 * kept events carry) and the period. A channel keeps issues with a kept event on it; counts still cover every channel.
 */
export function IssuePageFilters({ orgId, appId, state, onChange }: { orgId: string; appId: string; state: IssueListState; onChange: (patch: Partial<IssueListState>) => void }) {
  const channels = useQuery({
    queryKey: [...orgKeys.issues(orgId, appId), "suggest", "channel", "", state.days],
    queryFn: () => api.monitoring.suggestIssueSearch({ organizationId: orgId, appId, key: "channel", text: "", days: state.days }),
    staleTime: 60_000,
  });
  const names = (channels.data?.values ?? []).map((v) => v.value);
  if (state.channel && !names.includes(state.channel)) names.push(state.channel);
  return (
    <div role="group" aria-label="Page filters" className="flex flex-wrap items-center gap-2">
      <MenuSelect
        label="Channel"
        labelStyle="inline"
        value={state.channel}
        onValueChange={(v) => onChange({ channel: v })}
        options={[{ value: "", label: "All channels" }, ...names.map((n) => ({ value: n, label: n }))]}
        triggerClassName="min-w-36"
      />
      <MenuSelect
        label="Period"
        labelStyle="inline"
        value={String(state.days)}
        onValueChange={(v) => onChange({ days: Number(v) })}
        options={periods.map((d) => ({ value: String(d), label: `Last ${d} days` }))}
      />
    </div>
  );
}

/** The search box with the sort, the graph's span and the verified-only switch beside it. */
export function IssueToolbar({ orgId, appId, state, onChange, error }: {
  orgId: string;
  appId: string;
  state: IssueListState;
  onChange: (patch: Partial<IssueListState>) => void;
  error?: string;
}) {
  return (
    <div role="group" aria-label="Search and sort issues" className="flex flex-wrap items-start gap-2">
      <QuerySearchBox
        orgId={orgId}
        appId={appId}
        days={state.days}
        value={state.query}
        onChange={(query) => onChange({ query })}
        error={error}
        keys={queryKeys}
        remote
        label="Search issues"
        placeholder={'Search or filter: is:unresolved assigned:me device:"Pixel 8"'}
      />
      <MenuSelect label="Sort" labelStyle="inline" value={state.sort} onValueChange={(v) => onChange({ sort: v })} options={sortOptions} triggerClassName="min-w-36" />
      <MenuSelect
        label="Graph"
        labelStyle="inline"
        value={state.graph}
        onValueChange={(v) => onChange({ graph: v === "period" ? "period" : "24h" })}
        options={[
          { value: "24h", label: "24 hours" },
          { value: "period", label: `${state.days} days` },
        ]}
      />
      <label className="flex h-9 items-center gap-2 text-sm text-muted-foreground">
        <Checkbox checked={state.verifiedOnly} onCheckedChange={(on) => onChange({ verifiedOnly: on === true })} />
        Verified only
      </label>
    </div>
  );
}
