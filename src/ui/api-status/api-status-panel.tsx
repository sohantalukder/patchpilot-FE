"use client";

import { useQuery } from "@tanstack/react-query";

import { toApiStatusState } from "./state";
import { StatusIndicator } from "./status-indicator";

type Props = {
  /** Shown as the card heading, e.g. "Customer API". */
  service: string;
  /** Asks the API whether it is ready. Rejects when the API is unreachable. */
  check: () => Promise<boolean>;
  refetchIntervalMs?: number;
};

/** Live API status for a dashboard. The app supplies `check` from its own role's API client. */
export function ApiStatusPanel({ service, check, refetchIntervalMs = 30_000 }: Props) {
  const query = useQuery({ queryKey: ["api-status", service], queryFn: check, refetchInterval: refetchIntervalMs, retry: 1 });
  const updatedAt = Math.max(query.dataUpdatedAt, query.errorUpdatedAt);
  return (
    <StatusIndicator
      service={service}
      state={toApiStatusState(query)}
      checkedAt={updatedAt > 0 ? new Date(updatedAt) : undefined}
      onRetry={() => void query.refetch()}
      retrying={query.isFetching}
    />
  );
}
