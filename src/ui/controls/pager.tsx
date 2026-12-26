"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useState } from "react";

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

/**
 * The footer under a paged list: where you are on the left, a compact previous/next pair on the right. Hidden when
 * everything fits on one page. count (rows on this page) and pageSize, when given, show the row range.
 */
export function Pager({ page, nextToken, onPrevious, onNext, busy = false, count, pageSize }: {
  page: number;
  nextToken?: string;
  onPrevious: () => void;
  onNext: (token: string) => void;
  busy?: boolean;
  count?: number;
  pageSize?: number;
}) {
  if (page === 1 && !nextToken) return null;
  const first = pageSize && count ? (page - 1) * pageSize + 1 : undefined;
  const step =
    "inline-flex size-8 items-center justify-center text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:relative focus-visible:z-10 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40";
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 px-1 pt-3">
      <p className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
        {first !== undefined ? (
          <>
            Showing <span className="text-foreground">{first}–{first + count! - 1}</span>
            <span aria-hidden> · </span>
            <span className="sr-only">, </span>
          </>
        ) : null}
        Page {page}
      </p>
      <div className="inline-flex divide-x divide-border overflow-hidden rounded-md border bg-background shadow-xs">
        <button type="button" aria-label="Previous page" className={step} disabled={page === 1 || busy} onClick={onPrevious}>
          <ChevronLeft aria-hidden className="size-4" />
        </button>
        <button type="button" aria-label="Next page" className={step} disabled={!nextToken || busy} onClick={() => nextToken && onNext(nextToken)}>
          <ChevronRight aria-hidden className="size-4" />
        </button>
      </div>
    </nav>
  );
}
