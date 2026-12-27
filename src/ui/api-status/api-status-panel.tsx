"use client";

import { useQuery } from "@tanstack/react-query";

import { Popover, PopoverContent, PopoverTrigger } from "../components/popover";
import { toApiStatusState } from "./state";
import { StatusIndicator, statusCopy } from "./status-indicator";

type Props = {
  /** Shown as the heading, e.g. "Customer API". */
  service: string;
  /** Asks the API whether it is ready. Rejects when the API is unreachable. */
  check: () => Promise<boolean>;
  refetchIntervalMs?: number;
  /** Sidebar use: one row with a dot and label that opens the details in a popover. */
  compact?: boolean;
};

/** Live API status for a dashboard. The app supplies `check` from its own role's API client. */
export function ApiStatusPanel({ service, check, refetchIntervalMs = 30_000, compact = false }: Props) {
  const query = useQuery({ queryKey: ["api-status", service], queryFn: check, refetchInterval: refetchIntervalMs, retry: 1 });
  const updatedAt = Math.max(query.dataUpdatedAt, query.errorUpdatedAt);
  const state = toApiStatusState(query);
  const details = (
    <StatusIndicator
      service={service}
      state={state}
      checkedAt={updatedAt > 0 ? new Date(updatedAt) : undefined}
      onRetry={() => void query.refetch()}
      retrying={query.isFetching}
    />
  );
  if (!compact) return details;
  const { label, dot } = statusCopy[state];
  return (
    <Popover>
      <PopoverTrigger className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm text-sidebar-foreground hover:bg-sidebar-accent data-[state=open]:bg-sidebar-accent group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:[&>span:not(:first-child)]:sr-only">
        <span aria-hidden className={`size-2 shrink-0 rounded-full ${dot}`} />
        <span className="min-w-0 flex-1 truncate">{service}</span>
        <span className="text-xs text-sidebar-muted">{label}</span>
      </PopoverTrigger>
      <PopoverContent align="start" side="top" className="w-72">
        {details}
      </PopoverContent>
    </Popover>
  );
}
