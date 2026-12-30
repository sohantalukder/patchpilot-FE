import type { ErrorPoint } from "@patchpilot/api/customer";
import { BarList, LineChart, type Day } from "@patchpilot/ui/charts";
import { panelClass, Section } from "@patchpilot/ui/page";

import { reasonLines, reasonTotals } from "./breakdown-rules";
import { colorOf } from "./colors";

/** Why downloads failed and updates rolled back across every update: totals over the range and the main reasons per day. */
export function ReasonsSection({ errors, days, partial }: { errors: ErrorPoint[]; days: Day[]; partial: boolean }) {
  const totals = reasonTotals(errors, days);
  return (
    <Section id="reasons" title="Failure reasons" description="Installations that reported a failed download or a rollback, by reason, across every update. Each update's Problems section lists the devices.">
      <div className={`${panelClass} space-y-5 p-5`}>
        {totals.length ? (
          <>
            <BarList
              label="Installations per reason over the range"
              limit={6}
              rows={totals.map((r) => ({
                key: r.key,
                label: (
                  <>
                    {r.label} <span className="text-muted-foreground">· {r.kind === "download_failed" ? "download failed" : "rolled back"}</span>
                  </>
                ),
                value: r.installations,
              }))}
            />
            <LineChart
              days={days}
              partial={partial}
              label="Installations per reason per day"
              series={reasonLines(errors, days).map((l, i) => ({ ...l, color: colorOf(l.key, i) }))}
            />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">No failed downloads or rollbacks in this range. Reasons are counted from the last 90 days of reports onward.</p>
        )}
      </div>
    </Section>
  );
}
