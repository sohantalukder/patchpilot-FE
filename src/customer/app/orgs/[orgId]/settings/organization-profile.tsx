"use client";

import type { Organization } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { Initial } from "@patchpilot/ui/initial";
import { Stat, panelClass } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { formatTimestamp } from "../../../dates";
import { canReadBilling } from "../../../permissions";
import { roleLabel } from "../../../role-label";
import { routes } from "../../../routes";
import { getUsage, listApps, listMembers, orgKeys } from "../queries";

const count = (n: number | bigint) => Number(n).toLocaleString("en-US");

/** The organization at a glance: who you are in it, its plan, and how much of the plan it uses. */
export function OrganizationProfile({ org }: { org: Organization }) {
  const members = useQuery({ queryKey: orgKeys.members(org.id), queryFn: () => listMembers(org.id) });
  const apps = useQuery({ queryKey: orgKeys.apps(org.id), queryFn: () => listApps(org.id) });
  const usage = useQuery({ queryKey: orgKeys.usageSummary(org.id), queryFn: () => getUsage(org.id) });
  const plan = usage.data?.plan;
  const created = formatTimestamp(org.createTime);
  const billing = canReadBilling(org.myRole);
  return (
    <div className="space-y-4">
      <div className={`flex flex-wrap items-center gap-4 p-5 ${panelClass}`}>
        <Initial name={org.name} shape="circle" className="size-12 text-base" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold tracking-tight">{org.name}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            You&apos;re {/^[AEIOU]/.test(roleLabel(org.myRole)) ? "an" : "a"} {roleLabel(org.myRole).toLowerCase()} here
            {created ? (
              <>
                {" "}· Created <time dateTime={created.iso}>{created.text}</time>
              </>
            ) : null}
          </p>
        </div>
        {plan ? (
          billing ? (
            <Link href={routes.billing(org.id)} className="rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              <Badge variant="neutral">{plan.name} plan</Badge>
            </Link>
          ) : (
            <Badge variant="neutral">{plan.name} plan</Badge>
          )
        ) : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Members"
          value={members.data ? count(members.data.length) : "—"}
          hint={plan ? `${count(plan.seats)} seats on your plan` : <Link href={routes.members(org.id)} className="underline-offset-4 hover:underline">See everyone</Link>}
        />
        <Stat label="Apps" value={apps.data ? count(apps.data.length) : "—"} hint={plan ? `Up to ${count(plan.maxApps)} on your plan` : undefined} />
        <Stat
          label="Activations this month"
          value={usage.data ? count(usage.data.activationsUsed) : "—"}
          hint={plan ? `${count(plan.monthlyActivations)} included` : undefined}
        />
        <Stat label="Analytics history" value={plan ? `${plan.retentionDays} days` : "—"} hint="How far back usage charts go" />
      </div>
    </div>
  );
}
