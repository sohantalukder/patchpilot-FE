"use client";

import { Dialog, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger } from "@patchpilot/ui/components/dialog";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";

import { destinations, matching } from "./navigation";
import { listOrganizations, organizationsKey } from "./organization-list-query";
import { listApps, orgKeys } from "./orgs/[orgId]/queries";

/** Jump anywhere by typing: organizations, apps and their pages. Opens with ⌘K or Ctrl+K, or the search button. */
export function CommandPalette({ wide = false }: { wide?: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        className={`flex h-8 cursor-pointer items-center gap-2 rounded-md border bg-background px-2.5 text-[13px] text-muted-foreground hover:text-foreground ${wide ? "w-full group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0" : "sm:w-56"}`}
      >
        <Search aria-hidden className="size-4" />
        <span className={`truncate whitespace-nowrap ${wide ? "group-data-[collapsible=icon]:sr-only" : "hidden sm:inline"}`}>Search…</span>
        <span className="sr-only">or jump to</span>
        <kbd className="ml-auto rounded border px-1 font-sans text-[11px] group-data-[collapsible=icon]:hidden">⌘K</kbd>
      </DialogTrigger>
      <DialogPortal>
        <DialogOverlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
        <DialogContent className="fixed top-[15vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg">
          <DialogTitle className="sr-only">Search or jump to</DialogTitle>
          <DialogDescription className="sr-only">Type to filter, use the arrow keys to choose, Enter to open.</DialogDescription>
          {open ? <PaletteBody onDone={() => setOpen(false)} /> : null}
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}

function PaletteBody({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const { orgId } = useParams<{ orgId?: string }>();
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const apps = useQuery({ queryKey: orgKeys.apps(orgId ?? ""), queryFn: () => listApps(orgId!), enabled: !!orgId });
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const current = orgs.data?.find((o) => o.id === orgId);
  const results = matching(destinations(orgs.data ?? [], current, apps.data ?? []), query).slice(0, 12);
  const go = (href: string) => {
    onDone();
    router.push(href);
  };
  return (
    <div>
      <div className="flex items-center gap-2 border-b px-3">
        <Search aria-hidden className="size-4 text-muted-foreground" />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
          aria-label="Search or jump to"
          placeholder="Search organizations, apps and pages"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => Math.min(i + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter" && results[active]) {
              e.preventDefault();
              go(results[active].href);
            }
          }}
          className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      <ul id={listId} role="listbox" aria-label="Results" className="max-h-80 overflow-y-auto p-1.5">
        {results.length === 0 ? (
          <li className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing matches.</li>
        ) : (
          results.map((r, i) => (
            <li
              key={`${r.group}-${r.href}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(r.href)}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm aria-selected:bg-accent"
            >
              <span className="truncate">{r.label}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{r.group}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
