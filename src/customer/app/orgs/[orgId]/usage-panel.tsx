"use client";

import type { App, GetUsageData } from "@patchpilot/api/customer";
import { BarList, dayLabel, LineChart } from "@patchpilot/ui/charts";
import { panelClass, Section } from "@patchpilot/ui/page";
import Link from "next/link";

import { formatTimestamp } from "../../dates";
import { routes } from "../../routes";
import { meter } from "./billing/billing-rules";
import { monthToDate, projection, runningTotal } from "./usage-panel-rules";

/**
 * This month at a glance on the organization's home (insights slice 3): activations against the plan with a running
 * total and a straight-line estimate, when the count resets, apps against the plan, and which apps use the most.
 */
export function UsagePanel({ orgId, usage: u, apps, canReadBilling }: { orgId: string; usage: GetUsageData; apps: App[]; canReadBilling: boolean }) {
  const limit = u.plan?.monthlyActivations ?? 0;
  const used = Number(u.activationsUsed);
  const m = meter(used, limit);
  const days = monthToDate();
  const total = runningTotal(u.byDay, days);
  const est = projection(used, limit);
  const resets = formatTimestamp(u.resetTime);
  const name = new Map(apps.map((a) => [a.id, a.name]));
  const top = u.byApp.slice(0, 5);
  const rest = u.byApp.slice(5).reduce((n, a) => n + Number(a.activations), 0);
  const tone = m.over || used >= limit ? "bg-destructive" : m.percent >= 80 ? "bg-warning" : "bg-brand";

  return (
    <Section
      id="usage"
      title="This month"
      description="Activations count each installation once per update it confirms. Updates keep reaching devices when the limit is passed. A week later new code-update deployments stop; data rollouts and rollbacks keep working."
      action={
        canReadBilling ? (
          <Link href={routes.billing(orgId)} className="text-sm font-medium underline-offset-4 hover:underline">
            Plan and usage
          </Link>
        ) : null
      }
    >
      <div className={`${panelClass} grid gap-0 divide-y lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:divide-x lg:divide-y-0`}>
        <div className="space-y-4 p-5">
          <div className="space-y-2">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-2xl font-semibold tracking-tight tabular-nums">{used.toLocaleString("en-US")}</span>
              <span className="text-sm text-muted-foreground tabular-nums">
                of {limit.toLocaleString("en-US")} activations{u.plan ? ` on ${u.plan.name}` : ""}
              </span>
            </p>
            <div className="h-2 overflow-hidden rounded-full bg-muted" role="meter" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used} aria-label="Activations used this month">
              <div className={`h-full rounded-full ${tone}`} style={{ width: `${m.percent}%` }} />
            </div>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {est ? (
                <span>
                  At this pace about {est.total.toLocaleString("en-US")} by month end
                  {est.passesOn ? <span className="text-warning">, passing the limit around {dayLabel(est.passesOn)}</span> : null}.
                </span>
              ) : null}
              {resets ? (
                <span>
                  Resets <time dateTime={resets.iso}>{resets.text}</time>
                </span>
              ) : null}
              {u.plan ? (
                <span className="tabular-nums">
                  {u.appsUsed} of {u.plan.maxApps} apps
                </span>
              ) : null}
            </p>
          </div>
          <LineChart
            days={days}
            label="Activations this month, added up day by day, against the plan's limit"
            series={[
              { key: "used", label: "Activations so far", values: total, color: "var(--chart-1)" },
              ...(limit > 0 ? [{ key: "limit", label: "Plan limit", values: days.map(() => limit), color: "var(--chart-muted)", dashed: true }] : []),
            ]}
          />
        </div>
        <div className="space-y-3 p-5">
          <h3 className="text-sm font-medium">By app</h3>
          {top.length ? (
            <BarList
              label="Activations per app this month"
              rows={[
                ...top.map((a) => ({ key: a.appId, label: name.get(a.appId) ?? "An app", value: Number(a.activations) })),
                ...(rest ? [{ key: "rest", label: "Other apps", value: rest }] : []),
              ]}
            />
          ) : (
            <p className="text-sm text-muted-foreground">No activations yet this month.</p>
          )}
        </div>
      </div>
    </Section>
  );
}
