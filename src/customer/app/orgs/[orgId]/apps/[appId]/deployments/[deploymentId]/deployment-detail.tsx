"use client";

import { DeploymentState } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { Badge } from "@patchpilot/ui/components/badge";
import { DetailList, EmptyState, PageHeader, Section, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { formatTimestamp } from "../../../../../../dates";
import { routes } from "../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { platformLabel } from "../../../../app-rules";
import { getApp, getDeployment, listDeployments, orgKeys } from "../../../../queries";
import { DataTable, Td, Th, Tr } from "../../data-table";
import { percentLabel } from "../../deployment-rules";
import { DeploymentStateBadge } from "../../deployment-state";
import { CopyId } from "../../copy-id";
import { schemaLabel } from "../../data/schema-rules";
import { deploymentLabel, isDataDeployment } from "../../update-status";
import { ApprovalPanel } from "./approval-panel";
import { GuardrailPanel } from "./guardrail-panel";
import { IncidentHold } from "./incident-hold";
import { RolloutPanel } from "./rollout-panel";
import { supersession } from "../../supersession";
import { StepTrack } from "./step-track";

type Props = { orgId: string; appId: string; deploymentId: string; path: string };

/** One deployment: title and state, then its rollout, approval and signed steps beside a details card. */
export function DeploymentDetail({ orgId, appId, deploymentId, path }: Props) {
  const q = useQuery({ queryKey: orgKeys.deployment(orgId, appId, deploymentId), queryFn: () => getDeployment(orgId, appId, deploymentId) });
  const app = useQuery({ queryKey: orgKeys.app(orgId, appId), queryFn: () => getApp(orgId, appId) });
  const all = useQuery({ queryKey: orgKeys.deployments(orgId, appId), queryFn: () => listDeployments(orgId, appId) });
  useEndSessionOnUnauthenticated(q.error);

  if (q.isPending) {
    return (
      <Loading label="Loading deployment…" shape="text" />
    );
  }
  if (q.isError) {
    const code = rpcCode(q.error);
    if (code === "not_found" || code === "permission_denied") {
      return (
        <div className="mx-auto max-w-xl">
          <h1 className="sr-only">Deployment not found</h1>
          <EmptyState
            title="Deployment not found."
            action={
              <Link href={routes.app(orgId, appId)} className="font-medium text-foreground underline">
                Back to the app
              </Link>
            }
          >
            It may not exist, or it belongs to an organization you&apos;re not in.
          </EmptyState>
        </div>
      );
    }
    return <LoadError what="this deployment" onRetry={() => void q.refetch()} retrying={q.isFetching} />;
  }

  const { deployment: d, steps, approvalRequest } = q.data;
  const requested = formatTimestamp(d.createTime);
  const approvalExpires = formatTimestamp(d.approvalExpireTime);
  const pending = steps.find((s) => !s.published);
  const chain = all.data ? supersession(all.data, d) : {};
  const data = isDataDeployment(d);
  const link = (other: typeof d) => (
    <Link href={routes.deployment(orgId, appId, other.id)} className="underline-offset-4 hover:underline">
      {deploymentLabel(other)}
    </Link>
  );
  const canRoll = d.state === DeploymentState.APPROVED || d.state === DeploymentState.ACTIVE || d.state === DeploymentState.PAUSED;
  const approval = !d.approvalRequired
    ? "Not needed on this channel."
    : approvalExpires && d.state === DeploymentState.APPROVED
      ? `Approved; usable until ${approvalExpires.text}.`
      : d.state === DeploymentState.AWAITING_APPROVAL
        ? "Waiting for another member to approve."
        : "Decided.";

  return (
    <div className="space-y-8">
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span>
              {d.channel} · {platformLabel(d.platform)} · {deploymentLabel(d)}
            </span>
            <DeploymentStateBadge state={d.state} />
            {data ? <Badge variant="neutral">Data</Badge> : null}
          </span>
        }
        description="Prepare each rollout step here, then sign it with your deployment key in the CLI. Nothing reaches devices unsigned."
      />
      {d.hold ? <IncidentHold hold={d.hold} /> : null}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-10">
          <Section id="rollout" title="Rollout" description="Each step on the same 0–100% scale. Installations already in the rollout stay in it.">
            <div className="space-y-4">
              <StepTrack steps={steps} maxBasisPoints={d.maxBasisPoints} />
              {canRoll ? <RolloutPanel orgId={orgId} appId={appId} deployment={d} pending={pending} /> : null}
            </div>
          </Section>

          {canRoll && !data ? (
            <Section id="guardrail" title="Guardrail" description="Pauses new offers when too many installations roll the update back. It never rolls back for you.">
              <GuardrailPanel orgId={orgId} appId={appId} deployment={d} />
            </Section>
          ) : null}

          {d.state === DeploymentState.AWAITING_APPROVAL ? (
            <Section id="approval" title="Approval" description={approval}>
              <ApprovalPanel orgId={orgId} appId={appId} deployment={d} approvalRequest={approvalRequest} path={path} />
            </Section>
          ) : null}

          <Section id="history" title="Signed steps" description="Every step in order, with how long its signature stays valid.">
            {steps.length === 0 ? (
              <EmptyState title="No steps yet.">Prepare the first rollout step above.</EmptyState>
            ) : (
              <DataTable
                head={
                  <>
                    <Th className="text-right">Generation</Th>
                    <Th>Step</Th>
                    <Th>Status</Th>
                    <Th>Valid until</Th>
                  </>
                }
              >
                {steps.map((s) => {
                  const expires = formatTimestamp(s.expireTime);
                  return (
                    <Tr key={s.id}>
                      <Td className="text-right tabular-nums">{String(s.generation)}</Td>
                      <Td>{s.action === "withdraw" ? "Withdraw" : `Roll out to ${percentLabel(s.basisPoints)}`}</Td>
                      <Td className={s.published ? "" : "text-warning"}>{s.published ? "Published" : "Waiting for signature"}</Td>
                      <Td className="text-muted-foreground">{expires ? <time dateTime={expires.iso}>{expires.text}</time> : "—"}</Td>
                    </Tr>
                  );
                })}
              </DataTable>
            )}
          </Section>
        </div>

        <aside className="lg:sticky lg:top-32">
          <DetailList
            title="Details"
            items={[
              { label: "Deployment ID", value: <CopyId id={d.id} what="deployment" /> },
              ...(app.data ? [{ label: "App", value: app.data.name }] : []),
              { label: "Channel", value: `${d.channel} · ${platformLabel(d.platform)}` },
              ...(data
                ? [
                    {
                      label: "Revision",
                      value: (
                        <Link href={`${routes.appData(orgId, appId)}?tab=revisions`} className="underline-offset-4 hover:underline">
                          {deploymentLabel(d)}
                        </Link>
                      ),
                    },
                    { label: "Schema", value: <span className="font-mono text-[13px]">{schemaLabel(d.schema)}</span> },
                  ]
                : [
                    {
                      label: "Update",
                      value: (
                        <Link href={routes.update(orgId, appId, d.updateId)} className="underline-offset-4 hover:underline">
                          {deploymentLabel(d)}
                        </Link>
                      ),
                    },
                  ]),
              { label: "Rollout", value: `${percentLabel(d.currentBasisPoints)} of ${percentLabel(d.maxBasisPoints)}` },
              { label: "Generation", value: d.latestGeneration === 0n ? "None published" : String(d.latestGeneration) },
              { label: "Approval", value: approval },
              ...(chain.supersedes ? [{ label: "Supersedes", value: link(chain.supersedes) }] : []),
              ...(chain.supersededBy ? [{ label: "Superseded by", value: link(chain.supersededBy) }] : []),
              {
                label: "Requested",
                value: (
                  <>
                    {requested ? <time dateTime={requested.iso}>{requested.text}</time> : "—"}
                    {d.requestedByMe ? " · by you" : null}
                    {d.requestedByToken ? " · CLI" : null}
                  </>
                ),
              },
            ]}
          />
        </aside>
      </div>
    </div>
  );
}
