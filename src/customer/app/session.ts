"use client";

import { isUnauthenticated, rpcCode } from "@patchpilot/api/errors";
import { queryOptions, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { api } from "./api";

/** Query key of the signed-in identity; every other query belongs to that session. */
export const meKey = ["me"] as const;

/** The signed-in identity. Answers from the API (401, refused origin) are final; only outages retry once. */
export const meQuery = queryOptions({
  queryKey: meKey,
  queryFn: () => api.session.getMe({}),
  retry: (count, error) => (rpcCode(error) === "other" || rpcCode(error) === "unavailable") && count < 1,
});

/** The signed-in identity, for components rendered inside `SessionGate` (undefined elsewhere). */
export function useMe() {
  return useQuery(meQuery).data;
}

/**
 * Drops every cached account query and re-checks the session, so the sign-in
 * screen replaces the console and no account data stays in memory.
 */
export function endSession(client: QueryClient) {
  void client.resetQueries({ queryKey: meKey });
  client.removeQueries({ predicate: (query) => query.queryKey[0] !== meKey[0] });
}

/** Ends the session view when a query or mutation reports the session is gone (expired or revoked). */
export function useEndSessionOnUnauthenticated(error: unknown) {
  const client = useQueryClient();
  useEffect(() => {
    if (isUnauthenticated(error)) endSession(client);
  }, [client, error]);
}
