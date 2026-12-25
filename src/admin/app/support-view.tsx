"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { api } from "./api";
import { formatDateTime } from "./finance-dates";
import { FinanceTable, Td, Th } from "./finance-table";

const percent = (bp: number) => `${(bp / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}%`;

/** One organization's setup under an active support grant, read-only (ADR-0020). Each load is in the customer's audit log. */
export function SupportView({ orgId }: { orgId: string }) {
  const view = useQuery({
    queryKey: ["support", "view", orgId],
    queryFn: () => api.support.getSupportView({ organizationId: orgId }),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const back = (
    <Link href="/support" className={buttonClass.secondary}>
      Back to support access
    </Link>
  );
  if (view.isPending) return <Loading label="Loading the organization…" shape="rows" />;
  if (view.isError) {
    return rpcCode(view.error) === "not_found" ? (
      <EmptyState title="No active access to this organization.">
        Access ended, was revoked, or hasn&apos;t been allowed yet. {back}
      </EmptyState>
    ) : (
      <LoadError what="the organization" onRetry={() => void view.refetch()} retrying={view.isFetching} />
    );
  }
  const v = view.data;
  const appName = new Map(v.apps.map((a) => [a.id, a.name]));
  const channelName = new Map(v.apps.flatMap((a) => a.channels.map((c) => [c.id, c.name] as const)));
  return (
    <div className="space-y-10">
      <PageHeader title={v.organizationName} description={`Read-only support access until ${formatDateTime(v.expireTime)}. The owners can end it at any time.`} />
      <Section id="apps" title="Apps and channels">
        {v.apps.length === 0 ? (
          <EmptyState title="No apps yet." />
        ) : (
          <FinanceTable
            head={
              <>
                <Th>App</Th>
                <Th>Framework</Th>
                <Th>Channels</Th>
              </>
            }
          >
            {v.apps.map((a) => (
              <tr key={a.id} className="border-b last:border-0">
                <Td className="font-medium">{a.name}</Td>
                <Td>{a.framework}</Td>
                <Td>{a.channels.map((c) => `${c.name}${c.approvalRequired ? " (approval)" : ""}`).join(", ") || "—"}</Td>
              </tr>
            ))}
          </FinanceTable>
        )}
      </Section>
      <Section id="deployments" title="Deployments" description="Newest 50.">
        {v.deployments.length === 0 ? (
          <EmptyState title="No deployments yet." />
        ) : (
          <FinanceTable
            head={
              <>
                <Th>Created</Th>
                <Th>App</Th>
                <Th>Channel</Th>
                <Th>Content</Th>
                <Th>State</Th>
                <Th className="text-right">Ceiling</Th>
              </>
            }
          >
            {v.deployments.map((d) => (
              <tr key={d.id} className="border-b last:border-0">
                <Td>{formatDateTime(d.createTime)}</Td>
                <Td>{appName.get(d.appId) ?? "—"}</Td>
                <Td>
                  {channelName.get(d.channelId) ?? "—"} · {d.platform}
                </Td>
                <Td>{d.revisionNumber > 0 ? `Data · Revision #${d.revisionNumber}` : `Update #${d.updateNumber}`}</Td>
                <Td>
                  <Badge variant="secondary">{d.state.replaceAll("_", " ")}</Badge>
                </Td>
                <Td className="text-right font-mono text-[13px]">{percent(d.maxBasisPoints)}</Td>
              </tr>
            ))}
          </FinanceTable>
        )}
      </Section>
      <Section id="activity" title="Activity" description="Newest 100 audit events, without who did them.">
        {v.auditEvents.length === 0 ? (
          <EmptyState title="No activity yet." />
        ) : (
          <FinanceTable
            head={
              <>
                <Th>When</Th>
                <Th>Action</Th>
                <Th>Outcome</Th>
                <Th>By</Th>
              </>
            }
          >
            {v.auditEvents.map((e, i) => (
              <tr key={i} className="border-b last:border-0">
                <Td>{formatDateTime(e.occurTime)}</Td>
                <Td className="font-mono text-[13px]">{e.action}</Td>
                <Td>{e.outcome}</Td>
                <Td>{e.actorType.replace("_", " ")}</Td>
              </tr>
            ))}
          </FinanceTable>
        )}
      </Section>
      {back}
    </div>
  );
}
