import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { usePageTokens } from "@patchpilot/ui/pager";
import { useState } from "react";

/** Rows per page of a staff list; the API allows up to 200. */
export const pageSize = 50;

/**
 * A list's search box text, the settled query sent to the API, and its page
 * tokens. A new query, or any change in filters, goes back to page 1.
 */
export function useSearchPages(filters: unknown[] = []) {
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim());
  const pages = usePageTokens(JSON.stringify([query, ...filters]));
  return { search, setSearch, query, pages };
}
