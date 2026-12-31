"use client";

import { Checkbox } from "@patchpilot/ui/components/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@patchpilot/ui/components/popover";
import { buttonClass } from "@patchpilot/ui/buttons";
import { MenuSelect } from "@patchpilot/ui/menu-select";
import { SearchField } from "@patchpilot/ui/search-field";
import { ListFilter, X } from "lucide-react";

import { periods, priorities } from "./issue-rules";
import { SavedSearches, type SavableFilters } from "./saved-searches";

/** Everything the Issues list filters and sorts by. */
export type IssueFilters = SavableFilters;

const stateTabs = [
  { value: "unresolved", label: "Unresolved" },
  { value: "resolved", label: "Resolved" },
  { value: "ignored", label: "Ignored" },
  { value: "", label: "All" },
];
const sortOptions = [
  { value: "last_seen", label: "Last seen" },
  { value: "first_seen", label: "First seen" },
  { value: "events", label: "Most events" },
  { value: "installations", label: "Most installations" },
  { value: "priority", label: "Priority" },
];
const substatusOptions = [
  { value: "", label: "Any" },
  { value: "new", label: "New this week" },
  { value: "escalating", label: "Escalating" },
  { value: "regressed", label: "Regressed this week" },
  { value: "ongoing", label: "Ongoing" },
];
const assigneeOptions = [
  { value: "", label: "Anyone" },
  { value: "me", label: "Me" },
  { value: "none", label: "Nobody" },
];
const platformOptions = [
  { value: "", label: "Any" },
  { value: "android", label: "Android" },
  { value: "ios", label: "iOS" },
];

/** The filters behind the Filters button that are set, each as a chip label and the patch that clears it. */
function activeChips(f: IssueFilters): { label: string; clear: Partial<IssueFilters> }[] {
  const name = (list: { value: string; label: string }[], v: string) => list.find((o) => o.value === v)?.label ?? v;
  const chips: { label: string; clear: Partial<IssueFilters> }[] = [];
  if (f.priority) chips.push({ label: `Priority: ${name([...priorities], f.priority)}`, clear: { priority: "" } });
  if (f.substatus) chips.push({ label: name(substatusOptions, f.substatus), clear: { substatus: "" } });
  if (f.assignee) chips.push({ label: `Assigned to ${name(assigneeOptions, f.assignee).toLowerCase()}`, clear: { assignee: "" } });
  if (f.platform) chips.push({ label: name(platformOptions, f.platform), clear: { platform: "" } });
  if (f.appVersion.trim()) chips.push({ label: `Version ${f.appVersion.trim()}`, clear: { appVersion: "" } });
  if (f.verifiedOnly) chips.push({ label: "Verified only", clear: { verifiedOnly: false } });
  if (f.bookmarkedOnly) chips.push({ label: "My bookmarks", clear: { bookmarkedOnly: false } });
  return chips;
}

/**
 * The Issues list's toolbar: search and the state on the left, the period and sort on the right, and the rarer
 * filters behind one Filters button, shown as removable chips once set. Saved searches sit beside Filters.
 */
export function IssueFilterBar({ orgId, appId, filters, onChange }: {
  orgId: string;
  appId: string;
  filters: IssueFilters;
  onChange: (patch: Partial<IssueFilters>) => void;
}) {
  const chips = activeChips(filters);
  return (
    <div className="space-y-2">
      <div role="group" aria-label="Filter issues" className="flex flex-wrap items-center gap-2">
        <SearchField
          label="Search issues by type, message, culprit or #number"
          value={filters.search}
          onChange={(v) => onChange({ search: v })}
          placeholder="Search issues or #number"
          inputClassName="h-9 text-sm"
          className="w-full min-w-56 sm:w-auto sm:flex-1"
        />
        <div role="radiogroup" aria-label="State" className="inline-flex h-9 items-center rounded-md border bg-muted/40 p-0.5">
          {stateTabs.map((t) => {
            const on = filters.state === t.value;
            return (
              <button
                key={t.label}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange({ state: t.value })}
                className={`h-full rounded-[5px] px-3 text-sm transition-colors ${on ? "bg-background font-medium text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
        <Popover>
          <PopoverTrigger className={buttonClass.secondary}>
            <ListFilter aria-hidden className="size-4" />
            Filters
            {chips.length > 0 ? (
              <span className="grid min-w-5 place-items-center rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground tabular-nums">{chips.length}</span>
            ) : null}
          </PopoverTrigger>
          <PopoverContent align="start" className="w-80 space-y-3">
            <MenuSelect label="Priority" value={filters.priority} onValueChange={(v) => onChange({ priority: v })} options={[{ value: "", label: "Any" }, ...priorities]} triggerClassName="w-full" />
            <MenuSelect label="Lately" value={filters.substatus} onValueChange={(v) => onChange({ substatus: v })} options={substatusOptions} triggerClassName="w-full" />
            <MenuSelect label="Assigned to" value={filters.assignee} onValueChange={(v) => onChange({ assignee: v })} options={assigneeOptions} triggerClassName="w-full" />
            <MenuSelect label="Platform" value={filters.platform} onValueChange={(v) => onChange({ platform: v })} options={platformOptions} triggerClassName="w-full" />
            <label className="grid gap-1 text-xs font-medium text-muted-foreground">
              App version
              <input
                value={filters.appVersion}
                maxLength={64}
                onChange={(e) => onChange({ appVersion: e.target.value })}
                placeholder="e.g. 2.4.1"
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              />
            </label>
            <div className="grid gap-2 pt-1">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={filters.verifiedOnly} onCheckedChange={(on) => onChange({ verifiedOnly: on === true })} />
                Verified installations only
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={filters.bookmarkedOnly} onCheckedChange={(on) => onChange({ bookmarkedOnly: on === true })} />
                My bookmarks
              </label>
            </div>
          </PopoverContent>
        </Popover>
        <SavedSearches orgId={orgId} appId={appId} current={filters} onApply={(f) => onChange(f)} />
        <div className="flex items-center gap-2">
          <MenuSelect
            label="Period"
            labelStyle="hidden"
            value={String(filters.days)}
            onValueChange={(v) => onChange({ days: Number(v) })}
            options={periods.map((d) => ({ value: String(d), label: `Last ${d} days` }))}
          />
          <MenuSelect label="Sort" labelStyle="hidden" value={filters.sort} onValueChange={(v) => onChange({ sort: v })} options={sortOptions} triggerClassName="min-w-40" />
        </div>
      </div>
      {chips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
          {chips.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => onChange(c.clear)}
              aria-label={`Remove filter: ${c.label}`}
              className="inline-flex h-7 items-center gap-1 rounded-full border bg-muted/40 pr-2 pl-3 text-xs hover:bg-muted"
            >
              {c.label}
              <X aria-hidden className="size-3.5 text-muted-foreground" />
            </button>
          ))}
          <button type="button" onClick={() => onChange(Object.assign({}, ...chips.map((c) => c.clear)))} className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Clear all
          </button>
        </div>
      ) : null}
    </div>
  );
}
