"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { MenuSelect } from "@patchpilot/ui/menu-select";
import { useId, useState } from "react";

import { datasetOf, datasets } from "../explore/explore-fields";
import { QuerySearchBox } from "../query-search-box";

/** A widget as the page edits it (DashboardWidget without the message type). */
export type WidgetDraft = { id: string; title: string; kind: string; width: number; dataset: string; measure: string; groupBy: string; query: string };

export const kinds = [
  { value: "number", label: "Number" },
  { value: "line", label: "Line over time" },
  { value: "bar", label: "Bars" },
  { value: "table", label: "Table" },
];
export const widths = [
  { value: "1", label: "Narrow" },
  { value: "2", label: "Half" },
  { value: "4", label: "Full" },
];

/** A new widget ID unlike any of taken: "w" and a number. */
export function newWidgetId(taken: string[]): string {
  let n = taken.length + 1;
  while (taken.includes(`w${n}`)) n++;
  return `w${n}`;
}

/** The form that adds a widget: its title, kind, width and Explore query. The API checks the query when the dashboard is saved. */
export function WidgetForm({ orgId, appId, days, taken, onAdd, onCancel }: {
  orgId: string;
  appId: string;
  days: number;
  taken: string[];
  onAdd: (w: WidgetDraft) => void;
  onCancel: () => void;
}) {
  const titleId = useId();
  const [w, setW] = useState<WidgetDraft>({ id: newWidgetId(taken), title: "", kind: "line", width: 2, dataset: "errors", measure: "count", groupBy: "type", query: "" });
  const d = datasetOf(w.dataset);
  const set = (patch: Partial<WidgetDraft>) => setW((x) => ({ ...x, ...patch }));
  return (
    <form
      aria-label="Add a widget"
      className="space-y-3 rounded-md border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (w.title.trim()) onAdd({ ...w, title: w.title.trim(), groupBy: w.kind === "number" ? "" : w.groupBy });
      }}
    >
      <div className="flex flex-wrap items-end gap-3">
        <label htmlFor={titleId} className="grid gap-1 text-xs font-medium text-muted-foreground">
          Title
          <input
            id={titleId}
            value={w.title}
            maxLength={64}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="e.g. Errors by release"
            className="h-9 w-64 rounded-md border border-input bg-background px-2.5 text-sm text-foreground"
          />
        </label>
        <MenuSelect label="Kind" value={w.kind} onValueChange={(v) => set({ kind: v })} options={kinds} />
        <MenuSelect label="Width" value={String(w.width)} onValueChange={(v) => set({ width: Number(v) })} options={widths} />
        <MenuSelect
          label="Dataset"
          value={w.dataset}
          onValueChange={(v) => set({ dataset: v, measure: "count", groupBy: "", query: "" })}
          options={datasets.map((x) => ({ value: x.id, label: x.label }))}
        />
        <MenuSelect label="Visualize" value={w.measure} onValueChange={(v) => set({ measure: v })} options={d.measures} />
        {w.kind === "number" ? null : (
          <MenuSelect label="Group by" value={w.groupBy} onValueChange={(v) => set({ groupBy: v })} options={[{ value: "", label: "Nothing" }, ...d.groups]} />
        )}
      </div>
      <QuerySearchBox
        orgId={orgId}
        appId={appId}
        days={days}
        value={w.query}
        onChange={(query) => set({ query })}
        keys={d.keys}
        remote={w.dataset === "errors"}
        label="Widget filter"
        placeholder={`Filter ${d.rows} (optional)`}
      />
      <div className="flex gap-2">
        <button type="submit" className={buttonClass.primary} disabled={!w.title.trim()}>
          Add widget
        </button>
        <button type="button" className={buttonClass.secondary} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
