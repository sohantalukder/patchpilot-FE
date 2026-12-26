"use client";

import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { usePageTokens } from "@patchpilot/ui/pager";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

/** Rows per page; the API allows up to 200. */
export const pageSize = 50;

/** One page of a list and the API's token for the next one ("" at the end). */
export type Page<T> = { items: T[]; next: string };

/** What every paged list request carries. */
export type PageRequest = { pageSize: number; pageToken: string; search: string };

/**
 * A searchable, cursor-paged list: the search box text, the settled search the
 * API gets (once typing stops), the page tokens and the current page. A new
 * search goes back to page 1. key keeps the list's query-key prefix, so
 * invalidating that prefix refetches every page. Pass search when the box
 * lives in a parent (e.g. its Section's action slot).
 */
export function usePagedList<T>(
  key: readonly unknown[],
  fetchPage: (req: PageRequest) => Promise<Page<T>>,
  refetchInterval?: (page: Page<T> | undefined) => number | false,
  outerSearch?: string,
) {
  const [ownSearch, setSearch] = useState("");
  const search = outerSearch ?? ownSearch;
  const query = useDebouncedValue(search.trim());
  const pages = usePageTokens(JSON.stringify([query]));
  const list = useQuery({
    queryKey: [...key, query, pages.token],
    queryFn: () => fetchPage({ pageSize, pageToken: pages.token ?? "", search: query }),
    placeholderData: keepPreviousData,
    refetchInterval: refetchInterval ? (q) => refetchInterval(q.state.data) : undefined,
  });
  return { search, setSearch, query, pages, list };
}
