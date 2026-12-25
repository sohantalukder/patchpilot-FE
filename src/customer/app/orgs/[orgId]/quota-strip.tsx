"use client";

import type { GetUsageData } from "@patchpilot/api/customer";
import Link from "next/link";

import { formatTimestamp } from "../../dates";
import { routes } from "../../routes";
import { meter } from "./billing/billing-rules";
import { nearQuota } from "./overview-rules";

/** One line under the header once this month's activations near the plan's limit. Nothing otherwise. */
export function QuotaStrip({ orgId, usage: u, canReadBilling }: { orgId: string; usage: GetUsageData; canReadBilling: boolean }) {
  const limit = u.plan?.monthlyActivations ?? 0;
  const used = Number(u.activationsUsed);
  if (!nearQuota(used, limit, !!u.overLimitTime)) return null;
  const resets = formatTimestamp(u.resetTime);
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border px-4 py-2.5 text-sm">
      <span className="font-medium tabular-nums">
        {used.toLocaleString("en-US")} of {limit.toLocaleString("en-US")} activations
      </span>
      <span aria-hidden className="h-1.5 w-32 overflow-hidden rounded-full bg-muted">
        <span className="block h-full rounded-full bg-warning" style={{ width: `${meter(used, limit).percent}%` }} />
      </span>
      {resets ? (
        <span className="text-muted-foreground">
          Resets <time dateTime={resets.iso}>{resets.text}</time>
        </span>
      ) : null}
      {canReadBilling ? (
        <Link href={routes.billing(orgId)} className="ml-auto font-medium underline-offset-4 hover:underline">
          Plan and usage
        </Link>
      ) : null}
    </div>
  );
}
