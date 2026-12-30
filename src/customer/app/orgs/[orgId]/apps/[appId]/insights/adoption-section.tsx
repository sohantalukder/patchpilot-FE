import type { UsagePoint } from "@patchpilot/api/customer";
import { BarList, dayLabel, LineChart, type Day } from "@patchpilot/ui/charts";
import { panelClass, Section } from "@patchpilot/ui/page";

import { adoption, updatesOn } from "./breakdown-rules";
import { byUpdate, percent } from "./insights-rules";
import { colorOf } from "./colors";

/**
 * How far each update has spread: its share of each day's active installations for the most-run updates, and every
 * update's installations on the last day with reports.
 */
export function AdoptionSection({ usage, days, fullDays, partial, numberOf }: { usage: UsagePoint[]; days: Day[]; fullDays: Day[]; partial: boolean; numberOf: (id: string) => number | undefined }) {
  const complete = updatesOn(usage, fullDays, numberOf);
  const now = complete.day ? complete : updatesOn(usage, days, numberOf);
  const when = now.day && `On ${dayLabel(now.day)}${now.day === days.at(-1) && partial ? " so far" : ""} (UTC)`;
  const lines = adoption(usage, days, byUpdate(usage, days, numberOf));
  return (
    <Section id="adoption" title="Adoption" description="The share of each day's active installations running each update. The store build is the bundle shipped in the app.">
      <div className={`${panelClass} p-5`}>
        {now.rows.length ? (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <LineChart
              days={days}
              partial={partial}
              label="Share of active installations per update, per day"
              format={(n) => `${n.toLocaleString("en-US")}%`}
              series={lines.map((l, i) => ({ ...l, color: colorOf(l.key, i) }))}
            />
            <div className="space-y-3">
              <h3 className="text-sm font-medium">{when}</h3>
              <BarList
                label={`Installations per update on ${dayLabel(now.day!)}`}
                limit={6}
                rows={now.rows.map((r) => ({ key: r.key, label: r.label, value: r.installations, note: `(${percent(r.installations, now.total)})` }))}
              />
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No active installations in this range.</p>
        )}
      </div>
    </Section>
  );
}
