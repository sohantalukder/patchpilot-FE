"use client";

import { DeploymentState, type App, type Deployment } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { panelClass } from "@patchpilot/ui/page";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import Link from "next/link";

import { actionErrorMessage } from "../../../../action-error";
import { api } from "../../../../api";
import { routes } from "../../../../routes";
import { hasCodeUpdates } from "../../../../framework";
import { platformLabel } from "../../app-rules";
import { getUpdateHealth, orgKeys } from "../../queries";
import { ApprovalSwitch } from "./approval-switch";
import { channelRows, type ChannelRow } from "./channel-rows";
import { percentLabel } from "./deployment-rules";
import { updateLabel } from "./update-status";
import { funnelTotals, rateLabel } from "./usage-rules";

/** Every channel and platform the app has, with what it serves now, how healthy that is, and pause or resume. */
export function ChannelList({ orgId, app, deployments, isOwner }: { orgId: string; app: App; deployments: Deployment[]; isOwner: boolean }) {
  const rows = channelRows(app, deployments);
  return (
    <ul aria-label="Channels" className={`${panelClass} divide-y`}>
      {rows.map((r, i) => {
        const channel = app.channels.find((c) => c.name === r.channel);
        const first = rows.findIndex((x) => x.channel === r.channel) === i;
        return (
          <ChannelLine key={`${r.channel}-${r.platform}`} orgId={orgId} appId={app.id} row={r} code={hasCodeUpdates(app)}
            control={isOwner && first && channel ? <ApprovalSwitch orgId={orgId} appId={app.id} channel={channel} /> : null} />
        );
      })}
    </ul>
  );
}

function ChannelLine({ orgId, appId, row: r, code, control }: { orgId: string; appId: string; row: ChannelRow; code: boolean; control: React.ReactNode }) {
  const client = useQueryClient();
  const d = r.live;
  const health = useQuery({
    queryKey: orgKeys.updateHealth(orgId, appId, d?.updateId ?? ""),
    queryFn: () => getUpdateHealth(orgId, appId, d!.updateId),
    enabled: !!d,
  });
  const toggle = useMutation({
    mutationFn: async () => {
      const ids = { organizationId: orgId, appId, deploymentId: d!.id };
      if (d!.state === DeploymentState.PAUSED) await api.deployments.resumeDeployment(ids);
      else await api.deployments.pauseDeployment(ids);
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: orgKeys.deployments(orgId, appId) }),
  });
  const paused = d?.state === DeploymentState.PAUSED;
  const totals = health.data ? funnelTotals(health.data.points) : undefined;
  const rolledBack = totals && health.data ? rateLabel(totals.rolledBack, totals.started, health.data.minSample) : undefined;
  const target = `${r.channel} ${platformLabel(r.platform)}`;
  return (
    <li className="grid gap-x-6 gap-y-3 px-5 py-4 md:grid-cols-[12rem_minmax(0,1fr)_10rem_auto] md:items-center">
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 font-medium">
          {r.protected ? <Lock aria-label="Protected" className="size-3.5 text-muted-foreground" /> : null}
          {r.channel}
        </p>
        <p className="text-xs text-muted-foreground">
          {platformLabel(r.platform)}
          {r.protected ? " · needs approval" : ""}
        </p>
        {control}
      </div>
      <div className="min-w-0">
        {d ? (
          <>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <Link href={routes.update(orgId, appId, d.updateId)} className="truncate font-medium hover:underline">
                {updateLabel(d.updateNumber)}
              </Link>
              <span className={`shrink-0 tabular-nums ${paused ? "text-warning" : ""}`}>{paused ? "Paused" : `${percentLabel(d.currentBasisPoints)} of devices`}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className={`h-full rounded-full ${paused ? "bg-warning" : "bg-brand"}`} style={{ width: `${d.currentBasisPoints / 100}%` }} />
            </div>
          </>
        ) : code ? (
          <p className="text-sm text-muted-foreground">
            Store build only.{" "}
            <Link href={routes.appUpdates(orgId, appId)} className="font-medium text-foreground underline-offset-4 hover:underline">
              Deploy an update
            </Link>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Config, flags and resources ship from{" "}
            <Link href={routes.appData(orgId, appId)} className="font-medium text-foreground underline-offset-4 hover:underline">
              Data
            </Link>
          </p>
        )}
        {r.waiting ? (
          <Link href={routes.deployment(orgId, appId, r.waiting.id)} className="mt-2 inline-flex rounded-md border border-warning/40 bg-warning-soft px-2 py-0.5 text-xs font-medium text-warning">
            {updateLabel(r.waiting.updateNumber)} waiting for approval
          </Link>
        ) : null}
      </div>
      <p className="text-sm">
        {d ? (
          rolledBack ? (
            <>
              <span className="font-medium tabular-nums">{rolledBack}</span> <span className="text-muted-foreground">rolled back</span>
            </>
          ) : (
            <span className="text-muted-foreground">{health.isPending ? "…" : "Not enough data yet"}</span>
          )
        ) : null}
      </p>
      <div className="flex items-center gap-2 md:justify-end">
        {d ? (
          <>
            <button type="button" className={buttonClass.secondary} disabled={toggle.isPending} onClick={() => toggle.mutate()} aria-label={`${paused ? "Resume" : "Pause"} ${target}`}>
              {paused ? "Resume" : "Pause"}
            </button>
            <Link href={routes.deployment(orgId, appId, d.id)} className={buttonClass.secondary} aria-label={`Manage ${target}`}>
              Manage
            </Link>
          </>
        ) : null}
      </div>
      {toggle.isError ? (
        <p role="alert" className="text-sm text-destructive md:col-span-4">
          {actionErrorMessage(toggle.error, { permission_denied: "Your role can't pause or resume deployments." })}
        </p>
      ) : null}
    </li>
  );
}
