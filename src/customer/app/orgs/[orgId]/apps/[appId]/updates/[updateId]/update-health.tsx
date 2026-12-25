"use client";

import { BarList } from "@patchpilot/ui/charts";
import { EmptyState, Loading, Section, panelClass } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";

import { formatDateTime } from "../../../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { getUpdateHealth, orgKeys } from "../../../../queries";
import { funnelTotals, rateLabel } from "../../usage-rules";

/** What devices reported about one update: downloads, first starts, confirmed and rolled back (ADR-0017). */
export function UpdateHealth({ orgId, appId, updateId }: { orgId: string; appId: string; updateId: string }) {
  const q = useQuery({ queryKey: orgKeys.updateHealth(orgId, appId, updateId), queryFn: () => getUpdateHealth(orgId, appId, updateId) });
  useEndSessionOnUnauthenticated(q.error);
  const updated = formatDateTime(q.data?.computeTime);

  return (
    <Section
      id="health"
      title="Health"
      description={
        <>
          Installations with telemetry on, counted once per stage each UTC day.
          {updated ? (
            <>
              {" "}
              Updated <time dateTime={updated.iso}>{updated.text}</time>.
            </>
          ) : null}
        </>
      }
    >
      {q.isError ? (
        <LoadError what="health" onRetry={() => void q.refetch()} retrying={q.isFetching} />
      ) : q.isPending ? (
        <Loading label="Loading health…" shape="rows" />
      ) : q.data.points.length === 0 ? (
        <EmptyState title="No device has reported this update yet.">{"Reports arrive after an installation's next update check."}</EmptyState>
      ) : (
        <HealthPanel points={q.data.points} minSample={q.data.minSample} />
      )}
    </Section>
  );
}

function HealthPanel({ points, minSample }: { points: Parameters<typeof funnelTotals>[0]; minSample: number }) {
  const f = funnelTotals(points);
  const kept = rateLabel(f.healthy, f.started, minSample);
  const back = rateLabel(f.rolledBack, f.started, minSample);
  return (
    <div className={`${panelClass} space-y-5 p-5`}>
      <BarList
        label="Installations per stage"
        of={Math.max(f.downloaded, f.started)}
        rows={[
          { key: "downloaded", label: "Downloaded and verified", value: f.downloaded },
          { key: "started", label: "Started for the first time", value: f.started },
          { key: "healthy", label: "Confirmed healthy and kept", value: f.healthy, note: kept ? `(${kept} of started)` : undefined },
          { key: "rolled-back", label: "Rolled back on the device", value: f.rolledBack, note: back ? `(${back} of started)` : undefined },
        ]}
      />
      <p className="text-sm text-muted-foreground">
        {kept
          ? `Rates use the ${f.started.toLocaleString("en-US")} installations that started it.`
          : `Not enough data for rates yet: ${f.started.toLocaleString("en-US")} of ${minSample.toLocaleString("en-US")} started installations.`}
        {f.downloadFailed > 0 ? ` ${f.downloadFailed.toLocaleString("en-US")} failed-download ${f.downloadFailed === 1 ? "report" : "reports"} (an installation may report more than once).` : null}
      </p>
    </div>
  );
}
