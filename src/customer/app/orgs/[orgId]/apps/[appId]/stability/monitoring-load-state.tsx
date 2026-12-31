import { rpcCode } from "@patchpilot/api/errors";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState } from "@patchpilot/ui/page";

/** What a Stability screen shows when its data failed to load: the billing lockout, a missing record, or a retry. */
export function MonitoringLoadState({ error, what, missing, onRetry, retrying }: {
  error: unknown;
  /** What failed to load, e.g. "the issues". */
  what: string;
  /** The empty state's title when the record doesn't exist, e.g. "Issue not found." */
  missing: string;
  onRetry: () => void;
  retrying: boolean;
}) {
  const code = rpcCode(error);
  if (code === "permission_denied") {
    return <EmptyState title="Your role can't see monitoring.">Billing members don&apos;t see app errors and logs. Ask an owner or admin for another role.</EmptyState>;
  }
  if (code === "not_found" || code === "invalid_argument") {
    return <EmptyState title={missing}>It may not exist, or it belongs to an organization you&apos;re not in.</EmptyState>;
  }
  return <LoadError what={what} onRetry={onRetry} retrying={retrying} />;
}
