"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useState } from "react";

import { buttonClass } from "./buttons";

/**
 * Cursor paging state for an API that returns next_page_token: the tokens of
 * the pages already visited, so Previous needs no extra request. A new
 * resetKey (e.g. the search and filters) goes back to the first page during
 * render, so no request pairs a new search with an old page's token. reset
 * goes back to the first page on demand.
 */
export function usePageTokens(resetKey = "") {
  const [state, setState] = useState({ key: resetKey, stack: [""] });
  let stack = state.stack;
  if (state.key !== resetKey) {
    stack = [""];
    setState({ key: resetKey, stack });
  }
  return {
    token: stack[stack.length - 1],
    page: stack.length,
    next: useCallback((token: string) => setState((s) => ({ ...s, stack: [...s.stack, token] })), []),
    previous: useCallback(() => setState((s) => (s.stack.length > 1 ? { ...s, stack: s.stack.slice(0, -1) } : s)), []),
    reset: useCallback(() => setState((s) => ({ ...s, stack: [""] })), []),
  };
}

/** Previous and Next under a list, with the page number. Hidden when everything fits on one page. */
export function Pager({ page, nextToken, onPrevious, onNext, busy = false }: {
  page: number;
  nextToken?: string;
  onPrevious: () => void;
  onNext: (token: string) => void;
  busy?: boolean;
}) {
  if (page === 1 && !nextToken) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 pt-3">
      <button type="button" className={buttonClass.secondary} disabled={page === 1 || busy} onClick={onPrevious}>
        <ChevronLeft aria-hidden className="size-4" />
        Previous
      </button>
      <span className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
        Page {page}
      </span>
      <button type="button" className={buttonClass.secondary} disabled={!nextToken || busy} onClick={() => nextToken && onNext(nextToken)}>
        Next
        <ChevronRight aria-hidden className="size-4" />
      </button>
    </nav>
  );
}
