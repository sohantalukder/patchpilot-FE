"use client";

import type { GetBillingData } from "@patchpilot/api/customer";
import { BarList } from "@patchpilot/ui/charts";
import { Section, panelClass } from "@patchpilot/ui/page";

import { meter, monthLabel } from "./billing-rules";

/** This month against the plan's limits, then up to a year of activations. */
export function UsageMeters({ billing: b }: { billing: GetBillingData }) {
  const plan = b.plan!;
  const rows = [
    { label: "Healthy activations", used: Number(b.activationsUsed), limit: plan.monthlyActivations, unit: "this month" },
    { label: "Apps", used: b.appsUsed, limit: plan.maxApps, unit: "registered" },
    { label: "Seats", used: b.seatsUsed, limit: plan.seats, unit: "members and invitations; approvers are free" },
  ];
  const history = b.history.map((h) => ({ key: h.month, label: monthLabel(h.month), value: Number(h.activations) }));
  return (
    <Section
      id="usage"
      title={`Usage in ${monthLabel(b.month)}`}
      description="An activation is one installation running one update healthily, counted once, ever. Checks, retries, failed downloads and rollbacks are never counted. Months are UTC."
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <ul className={`${panelClass} divide-y`} aria-label="Usage against the plan">
          {rows.map((r) => {
            const m = meter(r.used, r.limit);
            return (
              <li key={r.label} className="px-5 py-4">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span>
                    {r.label} <span className="text-muted-foreground">· {r.unit}</span>
                  </span>
                  <span className="shrink-0 tabular-nums">
                    <span className={m.over ? "font-semibold text-warning" : "font-medium"}>{r.used.toLocaleString("en-US")}</span>
                    <span className="text-muted-foreground"> of {r.limit.toLocaleString("en-US")}</span>
                  </span>
                </div>
                <div
                  role="meter"
                  aria-label={r.label}
                  aria-valuemin={0}
                  aria-valuemax={r.limit}
                  aria-valuenow={Math.min(r.used, r.limit)}
                  aria-valuetext={`${r.used.toLocaleString("en-US")} of ${r.limit.toLocaleString("en-US")}${m.over ? ", over the limit" : ""}`}
                  className="mt-2 h-1.5 rounded-full bg-muted"
                >
                  <div className={`h-1.5 rounded-full ${m.over ? "bg-warning" : "bg-primary/75"}`} style={{ width: `${m.percent}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
        <div className={`${panelClass} p-5`}>
          <h3 className="mb-3 text-sm font-medium">Activations by month</h3>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">None yet. They appear once devices report a healthy update.</p>
          ) : (
            <BarList rows={history} label="Healthy activations by month" />
          )}
        </div>
      </div>
    </Section>
  );
}
