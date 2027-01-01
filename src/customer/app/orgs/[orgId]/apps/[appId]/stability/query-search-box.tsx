"use client";

import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";

import { api } from "../../../../../api";
import { orgKeys } from "../../../queries";
import { addTerm, queryTokens, quoteValue, removeTerm, type QueryKey } from "./issue-query";

/** A suggestion: a key to start a term with, or a whole term to add. */
type Option = { id: string; label: string; hint?: string; key?: string; term?: string };

/**
 * What the search box suggests for the term being typed: keys until a colon, then that key's values. With remote on,
 * values of event keys and custom tags, and the tag keys themselves, come from SuggestIssueSearch.
 */
function useSuggestions(orgId: string, appId: string, days: number, draft: string, keys: QueryKey[], remote: boolean) {
  const not = draft.startsWith("!");
  const body = not ? draft.slice(1) : draft;
  const colon = body.indexOf(":");
  const key = colon > 0 ? body.slice(0, colon) : "";
  const text = colon > 0 ? body.slice(colon + 1).replace(/^"/, "") : body;
  const known = keys.find((k) => k.key === key);
  const fromEvents = remote && key !== "" && (known?.fromEvents || !known);
  const sent = useDebouncedValue(text);
  const values = useQuery({
    queryKey: [...orgKeys.issues(orgId, appId), "suggest", key, sent, days],
    queryFn: () => api.monitoring.suggestIssueSearch({ organizationId: orgId, appId, key, text: sent, days }),
    enabled: fromEvents,
    staleTime: 60_000,
  });
  const tagKeys = useQuery({
    queryKey: [...orgKeys.issues(orgId, appId), "suggest", "", days],
    queryFn: () => api.monitoring.suggestIssueSearch({ organizationId: orgId, appId, key: "", text: "", days }),
    enabled: remote && colon < 0,
    staleTime: 60_000,
  });
  return { not, key, text, known, fromEvents, values, tagKeys, colon };
}

/**
 * A query search (Issues or Logs): one box holding the query's terms as removable chips, with a field for the next
 * term that suggests the given keys and then their values. Enter adds what is typed; Backspace in an empty field
 * takes the last chip back for editing.
 */
export function QuerySearchBox({ orgId, appId, days, value, onChange, error, keys, remote = false, label, placeholder }: {
  orgId: string;
  appId: string;
  days: number;
  value: string;
  onChange: (query: string) => void;
  error?: string;
  keys: QueryKey[];
  /** Asks SuggestIssueSearch for event values and custom tag keys (the Issues query). */
  remote?: boolean;
  label: string;
  placeholder: string;
}) {
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [navigated, setNavigated] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const errorId = useId();
  const tokens = queryTokens(value);
  const s = useSuggestions(orgId, appId, days, draft, keys, remote);
  const prefix = s.not ? "!" : "";

  const commit = (term: string) => {
    if (term.trim()) onChange(addTerm(value, term));
    setDraft("");
    setActive(0);
    setNavigated(false);
    input.current?.focus();
  };
  const chooseKey = (key: string) => {
    setDraft(`${prefix}${key}:`);
    setActive(0);
    setNavigated(false);
    input.current?.focus();
  };

  let options: Option[] = [];
  if (s.colon < 0) {
    const text = s.text.toLowerCase();
    const tags = (s.tagKeys.data?.values ?? []).map((v) => ({ key: v.value, label: "Custom tag" }));
    options = [...keys, ...tags]
      .filter((k) => k.key.startsWith(text))
      .map((k) => ({ id: `key-${k.key}`, label: `${k.key}:`, hint: k.label, key: k.key }));
  } else {
    const text = s.text.toLowerCase();
    const values = s.fromEvents
      ? (s.values.data?.values ?? []).map((v) => ({ value: v.value, label: `${Number(v.events).toLocaleString("en-US")} events` }))
      : (s.known?.values ?? []).filter((v) => v.value.startsWith(text) || v.label.toLowerCase().startsWith(text));
    options = values.map((v) => ({ id: `value-${v.value}`, label: v.value, hint: v.label, term: `${prefix}${s.key}:${quoteValue(v.value)}` }));
  }
  const showing = open && options.length > 0;
  const exact = options.find((o) => o.label.replace(/:$/, "").toLowerCase() === s.text.toLowerCase() && s.text !== "");
  const current = !showing ? undefined : navigated ? options[Math.min(active, options.length - 1)] : exact;

  const pick = (o: Option) => (o.key ? chooseKey(o.key) : commit(o.term ?? ""));

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      if (options.length) {
        setActive((a) => (navigated ? a + (e.key === "ArrowDown" ? 1 : options.length - 1) : e.key === "ArrowDown" ? 0 : options.length - 1) % options.length);
        setNavigated(true);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (current) pick(current);
      else commit(draft);
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Backspace" && draft === "" && tokens.length > 0) {
      e.preventDefault();
      setDraft(tokens[tokens.length - 1]!.raw);
      onChange(removeTerm(value, tokens.length - 1));
    }
  };

  return (
    <div className="relative min-w-0 flex-[999_1_32rem]">
      <div
        className={`flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border bg-background px-2.5 py-1 shadow-xs focus-within:ring-[3px] ${error ? "border-destructive focus-within:ring-destructive/30" : "border-input focus-within:border-ring focus-within:ring-ring/50"}`}
        onClick={() => input.current?.focus()}
      >
        <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <ul aria-label="Search terms" className="contents">
          {tokens.map((t, i) => (
            <li key={`${i}-${t.raw}`} className="inline-flex h-6 max-w-full items-center gap-1 rounded border bg-muted/60 pr-0.5 pl-2 text-xs">
              <span className="truncate">
                {t.not ? <span className="text-destructive">not </span> : null}
                {t.key ? <span className="text-muted-foreground">{t.key}:</span> : null}
                {t.value}
              </span>
              <button
                type="button"
                aria-label={`Remove ${t.raw}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(removeTerm(value, i));
                }}
                className="grid size-5 place-items-center rounded-sm text-muted-foreground hover:bg-background hover:text-foreground"
              >
                <X aria-hidden className="size-3" />
              </button>
            </li>
          ))}
        </ul>
        <input
          ref={input}
          role="combobox"
          aria-label={label}
          aria-expanded={showing}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={current ? `${listId}-${current.id}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          value={draft}
          maxLength={200}
          onChange={(e) => {
            setDraft(e.target.value);
            setActive(0);
            setNavigated(false);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          placeholder={tokens.length ? "Add a filter or text" : placeholder}
          className="h-7 min-w-48 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        {value ? (
          <button type="button" onClick={() => onChange("")} className="ml-auto text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Clear
          </button>
        ) : null}
      </div>
      <ul
        id={listId}
        role="listbox"
        aria-label="Suggestions"
        hidden={!showing}
        className="absolute top-full right-0 left-0 z-20 mt-1 max-h-72 overflow-y-auto rounded-md border bg-popover p-1 text-sm shadow-md"
      >
        {options.map((o) => (
          <li
            key={o.id}
            id={`${listId}-${o.id}`}
            role="option"
            aria-selected={o === current}
            onMouseDown={(e) => {
              e.preventDefault();
              pick(o);
            }}
            className={`flex cursor-pointer items-baseline justify-between gap-3 rounded-sm px-2 py-1.5 ${o === current ? "bg-accent text-accent-foreground" : ""}`}
          >
            <span className="truncate font-mono text-[13px]">{o.label}</span>
            {o.hint ? <span className="shrink-0 text-xs text-muted-foreground">{o.hint}</span> : null}
          </li>
        ))}
      </ul>
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
