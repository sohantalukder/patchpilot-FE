"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useState } from "react";

import { buttonClass } from "./buttons";

/**
 * Cursor paging state for an API that returns next_page_token: the tokens of
 * the pages already visited, so Previous needs no extra request. reset goes
 * back to the first page (on a new search or filter).
 */
export function usePageTokens() {
  const [stack, setStack] = useState<string[]>([""]);
  return {
    token: stack[stack.length - 1],
    page: stack.length,
    next: useCallback((token: string) => setStack((s) => [...s, token]), []),
    previous: useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []),
    reset: useCallback(() => setStack([""]), []),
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
