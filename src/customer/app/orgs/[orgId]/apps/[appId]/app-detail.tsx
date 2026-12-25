"use client";

import { DeploymentState } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { Badge } from "@patchpilot/ui/components/badge";
import { EmptyState, PageHeader, Section, Stat, panelClass, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { formatTimestamp } from "../../../../dates";
import { routes } from "../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { platformLabel, updateCreateCommand } from "../../app-rules";
import { getApp, listDeployments, listUpdates, orgKeys } from "../../queries";
import { CliCommand } from "./cli-command";
import { percentLabel } from "./deployment-rules";
import { DeploymentStateBadge } from "./deployment-state";
import { RolloutMeter } from "./rollout-meter";
import { shortId, UpdateStatusBadge } from "./update-status";
import { UsageSection } from "./usage-section";

const viewAll = "inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground";

/** The app's overview: headline numbers, device usage, what is rolling out now, the latest updates and the channels. */
export function AppDetail({ orgId, appId }: { orgId: string; appId: string }) {
  const app = useQuery({ queryKey: orgKeys.app(orgId, appId), queryFn: () => getApp(orgId, appId) });
  const deployments = useQuery({ queryKey: orgKeys.deployments(orgId, appId), queryFn: () => listDeployments(orgId, appId) });
  const updates = useQuery({ queryKey: orgKeys.updates(orgId, appId), queryFn: () => listUpdates(orgId, appId) });
  useEndSessionOnUnauthenticated(app.error ?? deployments.error ?? updates.error);

  if (app.isPending) {
    return (
      <Loading label="Loading app…" shape="text" />
    );
  }
  if (app.isError) {
    const code = rpcCode(app.error);
    if (code === "not_found" || code === "permission_denied") {
      return (
        <div className="mx-auto max-w-xl space-y-4">
          <h1 className="text-xl font-semibold">App not found</h1>
          <EmptyState title="It may not exist, or it belongs to an organization you're not in.">
            <Link href={routes.org(orgId)} className="font-medium text-foreground underline">
              Back to the organization
            </Link>
          </EmptyState>
        </div>
      );
    }
    return <LoadError what="this app" onRetry={() => void app.refetch()} retrying={app.isFetching} />;
  }

  const a = app.data;
  const live = (deployments.data ?? []).filter((d) => d.state === DeploymentState.ACTIVE);
  const recent = (updates.data ?? []).slice(0, 5);
  const latest = updates.data?.[0];
  const latestWhen = latest ? formatTimestamp(latest.createTime) : undefined;
  const protectedCount = a.channels.filter((c) => c.protected).length;

  return (
    <div className="space-y-8">
      <PageHeader
        title={a.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[13px]">{a.slug}</span>
            {a.platforms.map((p) => (
              <Badge key={p.platform} variant="outline" className="font-normal">
                {platformLabel(p.platform)} <span className="font-mono text-muted-foreground">{p.storeId}</span>
              </Badge>
            ))}
          </span>
        }
        actions={
          <Link href={routes.appUpdates(orgId, appId)} className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            Deploy an update
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Live rollouts" value={deployments.data ? live.length : "…"} hint={live.length === 1 ? "1 channel receiving an update" : "Active deployments"} />
        <Stat
          label="Latest update"
          value={latest ? <span className="font-mono text-xl">{shortId(latest.id)}</span> : updates.data ? "None" : "…"}
          hint={latestWhen ? <time dateTime={latestWhen.iso}>{latestWhen.text}</time> : "Created in the CLI"}
        />
        <Stat label="Platforms" value={a.platforms.length} hint={a.platforms.map((p) => platformLabel(p.platform)).join(" · ") || "None registered"} />
        <Stat label="Protected channels" value={protectedCount} hint={`of ${a.channels.length} ${a.channels.length === 1 ? "channel" : "channels"}`} />
      </div>

      <UsageSection orgId={orgId} appId={appId} />

      <Section
        id="live"
        title="Live rollouts"
        description="Updates reaching devices right now."
        action={
          <Link href={routes.appDeployments(orgId, appId)} className={viewAll}>
            All deployments <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        }
      >
        {deployments.isError ? (
          <LoadError what="the deployments" onRetry={() => void deployments.refetch()} retrying={deployments.isFetching} />
        ) : deployments.isPending ? (
          <Loading label="Loading deployments…" shape="rows" />
        ) : live.length === 0 ? (
          <EmptyState title="Nothing is rolling out.">Open a signed update and choose Deploy to start a rollout.</EmptyState>
        ) : (
          <ul className={`${panelClass} divide-y`}>
            {live.map((d) => (
              <li key={d.id} className="relative flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 hover:bg-muted/40">
                <div className="min-w-0 flex-1">
                  <Link href={routes.deployment(orgId, appId, d.id)} className="font-medium after:absolute after:inset-0 hover:underline">
                    <span className="font-mono text-[13px]">{shortId(d.updateId)}</span>
                    <span className="sr-only"> on {d.channel}</span>
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {d.channel} · {platformLabel(d.platform)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <RolloutMeter current={d.currentBasisPoints} max={d.maxBasisPoints} />
                  <span className="text-sm whitespace-nowrap tabular-nums">
                    {percentLabel(d.currentBasisPoints)} <span className="text-muted-foreground">of {percentLabel(d.maxBasisPoints)}</span>
                  </span>
                </div>
                <DeploymentStateBadge state={d.state} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Section
          id="recent-updates"
          title="Recent updates"
          action={
            <Link href={routes.appUpdates(orgId, appId)} className={viewAll}>
              All updates <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          }
        >
          {updates.isError ? (
            <LoadError what="the updates" onRetry={() => void updates.refetch()} retrying={updates.isFetching} />
          ) : updates.isPending ? (
            <Loading label="Loading updates…" shape="rows" />
          ) : recent.length === 0 ? (
            <EmptyState title="No updates yet.">
              <p>Create one from your project, then sign it with your content key. The key never leaves your machine.</p>
              <div className="mt-4 text-left">
                <CliCommand command={[`patchpilot init --app ${a.slug}`, ...a.platforms.map((p) => updateCreateCommand(p.platform))].join("\n")} />
              </div>
            </EmptyState>
          ) : (
            <ul className={`${panelClass} divide-y`}>
              {recent.map((u) => {
                const when = formatTimestamp(u.createTime);
                return (
                  <li key={u.id} className="relative flex items-center justify-between gap-4 px-5 py-3 hover:bg-muted/40">
                    <div className="min-w-0">
                      <Link href={routes.update(orgId, appId, u.id)} aria-label={`Update ${u.id}`} className="font-mono text-[13px] font-medium after:absolute after:inset-0 hover:underline">
                        {shortId(u.id)}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {platformLabel(u.platform)}
                        {when ? (
                          <>
                            {" · "}
                            <time dateTime={when.iso}>{when.text}</time>
                          </>
                        ) : null}
                      </p>
                    </div>
                    <UpdateStatusBadge status={u.status} />
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section id="channels" title="Channels" description="Protected channels need a second member's approval.">
          <ul className={`${panelClass} divide-y`}>
            {a.channels.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="font-mono text-[13px]">{c.name}</span>
                {c.protected ? <Badge variant="warning">Protected</Badge> : <span className="text-sm text-muted-foreground">Open</span>}
              </li>
            ))}
            {a.channels.length === 0 ? <li className="px-5 py-3 text-sm text-muted-foreground">No channels.</li> : null}
          </ul>
        </Section>
      </div>
    </div>
  );
}
