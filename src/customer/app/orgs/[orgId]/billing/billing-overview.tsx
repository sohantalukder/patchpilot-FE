"use client";

import type { GetBillingData } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { Loading, Section, panelClass } from "@patchpilot/ui/page";
import { useMutation, useQuery } from "@tanstack/react-query";
import { TriangleAlert } from "lucide-react";

import { actionErrorMessage } from "../../../action-error";
import { api } from "../../../api";
import { formatTimestamp } from "../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../session";
import { getBilling, orgKeys } from "../queries";
import { priceLabel, quotaNotice, statusLabel, type QuotaNotice } from "./billing-rules";
import { InvoiceList } from "./invoice-list";
import { openExternal } from "./open-external";
import { PlanTable } from "./plan-table";
import { UsageMeters } from "./usage-meters";

/** Everything on the billing page below the title, from one GetBilling call. */
export function BillingOverview({ orgId, canManage }: { orgId: string; canManage: boolean }) {
  const q = useQuery({ queryKey: orgKeys.billing(orgId), queryFn: () => getBilling(orgId) });
  useEndSessionOnUnauthenticated(q.error);
  if (q.isError) return <LoadError what="billing" onRetry={() => void q.refetch()} retrying={q.isFetching} />;
  if (q.isPending) return <Loading label="Loading billing…" shape="rows" />;
  const b = q.data;
  const notice = quotaNotice(b.overLimitTime, b.restrictTime);
  return (
    <div className="space-y-10">
      {notice ? <Notice notice={notice} /> : null}
      <CurrentPlan orgId={orgId} billing={b} canManage={canManage} />
      <UsageMeters billing={b} />
      <PlanTable orgId={orgId} billing={b} canManage={canManage} />
      <InvoiceList orgId={orgId} invoices={b.invoices} />
    </div>
  );
}

function Notice({ notice }: { notice: QuotaNotice }) {
  return (
    <div role="status" className="flex gap-3 rounded-xl border border-warning/40 bg-warning-soft p-4 text-sm">
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
      <div>
        <p className="font-medium text-warning">{notice.title}</p>
        <p className="mt-1 max-w-[70ch] text-foreground/85">{notice.body}</p>
      </div>
    </div>
  );
}

function CurrentPlan({ orgId, billing: b, canManage }: { orgId: string; billing: GetBillingData; canManage: boolean }) {
  const sub = b.subscription;
  const portal = useMutation({
    mutationFn: () => api.billing.openBillingPortal({ organizationId: orgId }),
    onSuccess: (res) => openExternal(res.portalUrl),
  });
  const periodEnd = formatTimestamp(sub?.periodEnd);
  const cancelAt = formatTimestamp(sub?.cancelTime);
  const graceEnd = formatTimestamp(sub?.graceEnd);
  const plan = b.plan!;
  return (
    <Section
      id="plan"
      title="Plan"
      description="Limits come from the plan in effect. A plan bought earlier keeps its terms when prices change."
      action={
        canManage && sub ? (
          <button type="button" className={buttonClass.secondary} disabled={portal.isPending} onClick={() => portal.mutate()}>
            {portal.isPending ? "Opening…" : "Manage payment and invoices"}
          </button>
        ) : null
      }
    >
      <div className={`${panelClass} flex flex-wrap items-center justify-between gap-4 px-5 py-4`}>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-semibold tracking-tight">{plan.name}</span>
            {sub ? <Badge variant={sub.status === "past_due" ? "warning" : sub.status === "canceled" ? "neutral" : "success"}>{statusLabel(sub.status)}</Badge> : null}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {sub?.status === "past_due" && graceEnd ? (
              <>
                We couldn&apos;t take the last payment. The plan stays in effect until <time dateTime={graceEnd.iso}>{graceEnd.text}</time>; update the payment method to keep it.
              </>
            ) : cancelAt ? (
              <>
                Ends on <time dateTime={cancelAt.iso}>{cancelAt.text}</time>, then the Free plan applies.
              </>
            ) : sub?.status === "canceled" ? (
              <>The subscription ended; the Free plan applies.</>
            ) : periodEnd && sub ? (
              <>
                {priceLabel(sub.plan?.priceCents ?? 0)} a month, renews on <time dateTime={periodEnd.iso}>{periodEnd.text}</time>.
              </>
            ) : (
              <>No subscription. Signing, rollback and offline fallback are the same on every plan.</>
            )}
          </p>
        </div>
      </div>
      {portal.isError ? <p role="alert" className="mt-2 text-sm text-destructive">{actionErrorMessage(portal.error, { unavailable: "Billing isn't set up on this server yet." })}</p> : null}
    </Section>
  );
}
