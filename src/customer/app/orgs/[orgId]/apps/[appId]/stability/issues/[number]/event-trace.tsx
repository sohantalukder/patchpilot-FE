"use client";

import { LoadError } from "@patchpilot/ui/load-error";
import { Loading } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { api } from "../../../../../../../api";
import { routes } from "../../../../../../../routes";
import { orgKeys } from "../../../../../queries";
import { durationText, TraceWaterfall, traceLengthMs } from "../../trace-waterfall";
import { SectionCard } from "./event-sections";

/**
 * The trace the event happened in (ADR-0045): a waterfall of its screen load, taps and HTTP calls with the error
 * marked, and a link to the trace page. Says so when the event has no trace or its trace wasn't sampled.
 */
export function EventTrace({ orgId, appId, traceId }: { orgId: string; appId: string; traceId: string }) {
  const trace = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "trace", traceId],
    queryFn: () => api.monitoring.getTrace({ organizationId: orgId, appId, traceId }),
    enabled: traceId !== "",
  });
  const spans = trace.data?.spans ?? [];
  const errors = trace.data?.errors ?? [];
  const total = traceLengthMs(spans);
  let body;
  if (!traceId) {
    body = (
      <p className="px-4 py-3 text-sm text-muted-foreground">
        No trace for this event. Owners and admins turn tracing on with the trace sample rate under Stability settings, and the app needs SDK tracing calls.
      </p>
    );
  } else if (trace.isPending) {
    body = (
      <div className="p-4">
        <Loading label="Loading the trace…" shape="text" />
      </div>
    );
  } else if (trace.isError) {
    body = (
      <div className="p-4">
        <LoadError what="the trace" onRetry={() => void trace.refetch()} retrying={trace.isFetching} />
      </div>
    );
  } else if (spans.length === 0) {
    body = <p className="px-4 py-3 text-sm text-muted-foreground">This trace wasn&apos;t sampled, so its spans weren&apos;t kept. Its errors and logs still link here.</p>;
  } else {
    body = <TraceWaterfall spans={spans} errors={errors} />;
  }
  return (
    <SectionCard
      id="trace"
      title="Trace preview"
      meta={
        traceId ? (
          <>
            <span className="font-mono">{traceId.slice(0, 8)}</span>
            {spans.length ? ` · ${spans.length} spans · ${durationText(total)} · ${errors.length} ${errors.length === 1 ? "error" : "errors"}` : null}
          </>
        ) : undefined
      }
      tools={
        traceId ? (
          <Link href={routes.appTrace(orgId, appId, traceId)} className="text-xs font-medium underline-offset-4 hover:underline">
            View full trace
          </Link>
        ) : null
      }
    >
      {body}
    </SectionCard>
  );
}
