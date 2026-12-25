"use client";

import { ErrorScreen } from "@patchpilot/ui/error-reporting";

/** A page that threw: reported once (ADR-0022), with a way to try again. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen app="web" endpoint="/api/client-errors" error={error} retry={retry} />;
}
