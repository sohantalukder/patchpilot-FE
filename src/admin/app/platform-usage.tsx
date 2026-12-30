"use client";

import { DailyColumns, dayLabel, lastDays } from "@patchpilot/ui/charts";
import { EmptyState, Loading, Section, Stat, panelClass } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";

import { api } from "./api";

const DAYS = 30;

/** Platform-wide daily totals for operations, security and staff admins (ADR-0017 §10). Names no tenant. */
export function PlatformUsage() {
  const q = useQuery({ queryKey: ["platform-usage", DAYS], queryFn: async () => (await api.operations.getPlatformUsage({ days: DAYS })).days });

  return (
    <Section id="platform" title="Platform usage" description="Totals across every organization, from devices with telemetry on. No organization or app is named here.">
      {q.isError ? (
        <LoadError what="platform usage" onRetry={() => void q.refetch()} retrying={q.isFetching} />
      ) : q.isPending ? (
        <Loading label="Loading platform usage…" shape="rows" />
      ) : q.data.length === 0 ? (
        <EmptyState title="No device reports yet.">Totals appear once any app sends telemetry.</EmptyState>
      ) : (
        <Totals days={q.data} />
      )}
    </Section>
  );
}

function Totals({ days }: { days: { day: string; activeInstallations: bigint; apps: number; organizations: number }[] }) {
  const latest = days[days.length - 1]!;
  const byDay = new Map(days.map((d) => [d.day, Number(d.activeInstallations)]));
  const points = lastDays(DAYS).map((day) => ({ day, value: byDay.get(day) ?? 0 }));
  const when = `On ${dayLabel(latest.day)} (UTC)`;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Active installations" value={Number(latest.activeInstallations).toLocaleString("en-US")} hint={when} />
        <Stat label="Reporting apps" value={latest.apps.toLocaleString("en-US")} hint={when} />
        <Stat label="Reporting organizations" value={latest.organizations.toLocaleString("en-US")} hint={when} />
      </div>
      <div className={`${panelClass} p-5`}>
        <h3 className="mb-3 text-sm font-medium">Active installations, last {DAYS} days</h3>
        <DailyColumns partial points={points} unit={["installation", "installations"]} label={`Platform active installations per day, last ${DAYS} days`} />
      </div>
    </div>
  );
}
