"use client";

import { lastRequestId } from "@patchpilot/api/transport";
import { ErrorScreen } from "@patchpilot/ui/error-reporting";

/** A page that threw: reported once (ADR-0022), with a way to try again. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen app="customer" endpoint="/api/v1/client-errors" error={error} retry={retry} requestId={lastRequestId()} />;
}
