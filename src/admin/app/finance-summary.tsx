"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, Section, Stat } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";

import { api } from "./api";
import { FinanceTable, Td, Th, Tr } from "./finance-table";
import { money, usd } from "./finance-rules";
import { formatDate } from "./finance-dates";

export const financeKey = ["finance", "overview"] as const;

/** Revenue estimate, subscription states and recent adjustments. */
export function FinanceSummary() {
  const q = useQuery({ queryKey: financeKey, queryFn: () => api.finance.getFinanceOverview({}) });
  if (q.isError) return <LoadError what="finance" onRetry={() => void q.refetch()} retrying={q.isFetching} />;
  if (q.isPending) return <Loading label="Loading finance…" shape="rows" />;
  const d = q.data;
  const paying = d.subscriptions.filter((s) => s.status === "active" || s.status === "past_due").length;
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="List-price MRR (estimate)" value={usd(d.listPriceMrrCents)} hint="No discounts, tax, fees or refunds" />
        <Stat label="Paying subscriptions" value={paying.toLocaleString("en-US")} hint="Active or past due" />
        <Stat label="Events needing a look" value={d.failedEvents.toLocaleString("en-US")} hint="Failed webhook events" />
      </div>
      <Section id="subscriptions" title="Subscriptions" description="Most recently changed first, up to 200.">
        {d.subscriptions.length === 0 ? (
          <EmptyState title="No subscriptions yet." />
        ) : (
          <FinanceTable
            head={
              <>
                <Th>Organization</Th>
                <Th>Plan</Th>
                <Th>Status</Th>
                <Th>Period ends</Th>
                <Th>Changed</Th>
              </>
            }
          >
            {d.subscriptions.map((s) => (
              <Tr key={s.organizationId}>
                <Td className="font-mono text-[13px]">{s.organizationId}</Td>
                <Td>
                  {s.planCode} <span className="text-muted-foreground">v{s.planVersion}</span>
                </Td>
                <Td>
                  <Badge variant={s.status === "past_due" ? "warning" : s.status === "active" || s.status === "trialing" ? "success" : "neutral"}>{s.status.replace("_", " ")}</Badge>
                </Td>
                <Td>{formatDate(s.periodEnd)}</Td>
                <Td>{formatDate(s.updateTime)}</Td>
              </Tr>
            ))}
          </FinanceTable>
        )}
      </Section>
      <Section id="adjustments" title="Refunds and adjustments" description="As Paddle reported them, newest first.">
        {d.adjustments.length === 0 ? (
          <EmptyState title="No refunds or adjustments." />
        ) : (
          <FinanceTable
            head={
              <>
                <Th>Organization</Th>
                <Th>Action</Th>
                <Th>Status</Th>
                <Th className="text-right">Amount</Th>
                <Th>Updated</Th>
              </>
            }
          >
            {d.adjustments.map((a) => (
              <Tr key={a.id}>
                <Td className="font-mono text-[13px]">{a.organizationId}</Td>
                <Td>{a.action.replace("_", " ")}</Td>
                <Td>{a.status.replace("_", " ")}</Td>
                <Td className="text-right">{money(a.totalMinor, a.currency)}</Td>
                <Td>{formatDate(a.updateTime)}</Td>
              </Tr>
            ))}
          </FinanceTable>
        )}
      </Section>
    </>
  );
}
