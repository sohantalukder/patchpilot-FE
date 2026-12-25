"use client";

import { GlobalErrorScreen } from "@patchpilot/ui/error-reporting";

/** The root layout itself threw: a bare document, reported once (ADR-0022). */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return <GlobalErrorScreen app="customer" endpoint="/api/v1/client-errors" error={error} retry={retry} />;
}
