import { createConnectTransport } from "@connectrpc/connect-web";
import type { Transport } from "@connectrpc/connect";

/** Same signature as the global fetch; injectable for tests. */
export type FetchLike = typeof globalThis.fetch;

/**
 * Connect transport for the app's own `/api` proxy (ADR-0010). JSON over POST,
 * and cookies only for the same origin, so the session never leaves the app host.
 */
export function createTransport(baseUrl: string, fetchImpl: FetchLike = globalThis.fetch): Transport {
  return createConnectTransport({
    baseUrl,
    useBinaryFormat: false,
    fetch: async (input, init) => {
      const res = await fetchImpl(input, { ...init, credentials: "same-origin" });
      last = res.headers?.get("X-Request-Id") ?? last;
      return res;
    },
  });
}

let last = "";

/** The request ID of the latest API answer, so a crash report can be joined to its request log (ADR-0022). */
export function lastRequestId(): string {
  return last;
}
