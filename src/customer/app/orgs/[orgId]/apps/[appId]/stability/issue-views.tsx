"use client";

import { Popover, PopoverContent, PopoverTrigger } from "@patchpilot/ui/components/popover";
import { buttonClass } from "@patchpilot/ui/buttons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { useId, useState } from "react";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { orgKeys } from "../../../queries";
import { defaultViews, filterAsQuery } from "./issue-query";

/** What a view sets on the Issues list. */
export type ViewChoice = { query: string; sort: string; days?: number };

const tabClass = (on: boolean) =>
  `inline-flex h-9 items-center gap-1 border-b-2 px-3 text-sm whitespace-nowrap transition-colors ${on ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`;

/**
 * The Issues list's views as tabs: the ready-made ones every member has, then the caller's saved views (private to
 * each member, at most 20 per app), then Save view for the current query, sort and period. The tab whose query and
 * sort match the list is marked current.
 */
export function IssueViews({ orgId, appId, query, sort, days, onSelect }: {
  orgId: string;
  appId: string;
  query: string;
  sort: string;
  days: number;
  onSelect: (v: ViewChoice) => void;
}) {
  const client = useQueryClient();
  const key = [...orgKeys.issues(orgId, appId), "saved-searches"] as const;
  const saved = useQuery({ queryKey: key, queryFn: () => api.monitoring.listSavedSearches({ organizationId: orgId, appId }) });
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const nameId = useId();
  const save = useMutation({
    mutationFn: (n: string) => api.monitoring.saveSearch({ organizationId: orgId, appId, name: n, days, filter: { query, sort } }),
    onSuccess: () => {
      setName("");
      setOpen(false);
      void client.invalidateQueries({ queryKey: key });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.monitoring.deleteSavedSearch({ organizationId: orgId, appId, id }),
    onSuccess: () => void client.invalidateQueries({ queryKey: key }),
  });
  const mine = (saved.data?.searches ?? []).map((s) => ({ id: s.id, name: s.name, query: s.filter ? filterAsQuery(s.filter) : "", sort: s.filter?.sort || "last_seen", days: s.days || 14 }));
  const isCurrent = (v: { query: string; sort: string }) => v.query === query.trim() && v.sort === sort;
  const matched = [...defaultViews, ...mine].some(isCurrent);

  return (
    <div className="space-y-1">
      <nav aria-label="Views" className="flex items-end gap-1 overflow-x-auto border-b">
        {defaultViews.map((v) => (
          <button key={v.id} type="button" aria-current={isCurrent(v) ? "true" : undefined} className={tabClass(isCurrent(v))} onClick={() => onSelect({ query: v.query, sort: v.sort })}>
            {v.name}
          </button>
        ))}
        {mine.map((v) => (
          <span key={v.id} className={`${tabClass(isCurrent(v))} pr-1`}>
            <button type="button" aria-current={isCurrent(v) ? "true" : undefined} className="max-w-48 truncate" onClick={() => onSelect({ query: v.query, sort: v.sort, days: v.days })}>
              {v.name}
            </button>
            <button
              type="button"
              aria-label={`Delete view ${v.name}`}
              disabled={remove.isPending}
              onClick={() => remove.mutate(v.id)}
              className="grid size-6 place-items-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X aria-hidden className="size-3.5" />
            </button>
          </span>
        ))}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger className={`${tabClass(false)} ${matched ? "" : "text-foreground"}`}>
            <Plus aria-hidden className="size-4" />
            Save view
          </PopoverTrigger>
          <PopoverContent align="start" className="w-80">
            <form
              className="grid gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) save.mutate(name.trim());
              }}
            >
              <label htmlFor={nameId} className="grid gap-1 text-xs font-medium text-muted-foreground">
                Save this search, sort and period as
                <input
                  id={nameId}
                  value={name}
                  maxLength={64}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Mine, high priority"
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground"
                />
              </label>
              <p className="font-mono text-xs break-words text-muted-foreground">{query.trim() || "every issue"}</p>
              <button type="submit" className={buttonClass.primary} disabled={save.isPending || !name.trim()}>
                Save view
              </button>
              {save.isError ? (
                <p role="alert" className="text-sm text-destructive">
                  {actionErrorMessage(save.error, { aborted: "You keep at most 20 saved views per app; delete one first." })}
                </p>
              ) : null}
            </form>
          </PopoverContent>
        </Popover>
      </nav>
      {remove.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {actionErrorMessage(remove.error, {})}
        </p>
      ) : null}
    </div>
  );
}
