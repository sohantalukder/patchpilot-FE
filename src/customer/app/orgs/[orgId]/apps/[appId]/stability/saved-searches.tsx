"use client";

import { Popover, PopoverContent, PopoverTrigger } from "@patchpilot/ui/components/popover";
import { buttonClass } from "@patchpilot/ui/buttons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Trash2 } from "lucide-react";
import { useId, useState } from "react";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { orgKeys } from "../../../queries";

/** The fields of the Issues list's filters a saved search keeps. */
export type SavableFilters = {
  search: string;
  sort: string;
  state: string;
  priority: string;
  substatus: string;
  assignee: string;
  platform: string;
  appVersion: string;
  verifiedOnly: boolean;
  bookmarkedOnly: boolean;
  days: number;
};

/**
 * The caller's saved Issues filters for an app, behind one Saved button: apply one, delete one, or save the current
 * filters under a name. Saved searches are private to each member.
 */
export function SavedSearches({ orgId, appId, current, onApply }: { orgId: string; appId: string; current: SavableFilters; onApply: (f: SavableFilters) => void }) {
  const client = useQueryClient();
  const key = [...orgKeys.issues(orgId, appId), "saved-searches"] as const;
  const searches = useQuery({ queryKey: key, queryFn: () => api.monitoring.listSavedSearches({ organizationId: orgId, appId }) });
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const nameId = useId();
  const { days, ...filter } = current;
  const save = useMutation({
    mutationFn: (n: string) => api.monitoring.saveSearch({ organizationId: orgId, appId, name: n, days, filter }),
    onSuccess: () => {
      setName("");
      void client.invalidateQueries({ queryKey: key });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.monitoring.deleteSavedSearch({ organizationId: orgId, appId, id }),
    onSuccess: () => void client.invalidateQueries({ queryKey: key }),
  });
  const list = searches.data?.searches ?? [];
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={buttonClass.secondary}>
        <Bookmark aria-hidden className="size-4" />
        Saved
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-0">
        <p className="border-b px-4 py-2.5 text-sm font-medium">Saved searches</p>
        {list.length === 0 ? (
          <p className="px-4 py-3 text-sm text-muted-foreground">None yet. Save the filters you use often.</p>
        ) : (
          <ul className="max-h-64 overflow-y-auto py-1">
            {list.map((s) => (
              <li key={s.id} className="group flex items-center gap-1 px-1">
                <button
                  type="button"
                  className="min-w-0 flex-1 truncate rounded-sm px-3 py-1.5 text-left text-sm hover:bg-accent"
                  onClick={() => {
                    const f = s.filter;
                    if (f) {
                      onApply({ search: f.search, sort: f.sort || "last_seen", state: f.state, priority: f.priority, substatus: f.substatus, assignee: f.assignee,
                        platform: f.platform, appVersion: f.appVersion, verifiedOnly: f.verifiedOnly, bookmarkedOnly: f.bookmarkedOnly, days: s.days || 14 });
                    }
                    setOpen(false);
                  }}
                >
                  {s.name}
                </button>
                <button
                  type="button"
                  aria-label={`Delete saved search ${s.name}`}
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(s.id)}
                  className="grid size-8 place-items-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <Trash2 aria-hidden className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="flex items-end gap-2 border-t px-4 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) save.mutate(name.trim());
          }}
        >
          <label htmlFor={nameId} className="grid flex-1 gap-1 text-xs font-medium text-muted-foreground">
            Save current filters as
            <input
              id={nameId}
              value={name}
              maxLength={64}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mine, high priority"
              className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground"
            />
          </label>
          <button type="submit" className={buttonClass.primary} disabled={save.isPending || !name.trim()}>
            Save
          </button>
        </form>
        {save.isError || remove.isError ? (
          <p role="alert" className="px-4 pb-3 text-sm text-destructive">
            {actionErrorMessage((save.error ?? remove.error)!, { aborted: "You keep at most 20 saved searches per app; delete one first." })}
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
