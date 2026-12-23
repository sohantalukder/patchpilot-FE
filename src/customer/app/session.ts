"use client";

import { isUnauthenticated } from "@patchpilot/api/errors";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

/** Query key of the signed-in identity; every other query belongs to that session. */
export const meKey = ["me"] as const;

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
