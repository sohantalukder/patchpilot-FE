"use client";

import type { App } from "@patchpilot/api/customer";
import { Initial } from "@patchpilot/ui/initial";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { routes } from "../../routes";
import { AppActionsMenu } from "./app-actions-menu";
import { platformLabel } from "./app-rules";
import { percentLabel } from "./apps/[appId]/deployment-rules";
import { Td, Tr } from "./apps/[appId]/data-table";
import { channelChips, compact, type ChannelChip } from "./overview-rules";
import { listDeployments, orgKeys } from "./queries";
import { RestoreApp } from "./restore-app";

/**
 * One app in the organization's table: production and staging at a glance, this month's activations and its actions
 * menu. An app waiting to be deleted (only owners list it) shows its purge date and Restore instead.
 */
export function AppTableRow({ orgId, app, activations, canEdit, canDelete }: { orgId: string; app: App; activations: bigint; canEdit: boolean; canDelete: boolean }) {
  const deleting = app.deleteTime !== undefined;
  const deployments = useQuery({ queryKey: orgKeys.deployments(orgId, app.id), queryFn: () => listDeployments(orgId, app.id), enabled: !deleting });
  if (deleting) {
    return (
      <Tr>
        <Td>
          <div className="flex items-center gap-3 text-muted-foreground">
            <Initial name={app.name} shape="square" className="size-7 rounded-md text-xs opacity-60" />
            <span className="truncate font-medium">{app.name}</span>
          </div>
        </Td>
        <Td className="text-muted-foreground">{app.platforms.map((p) => platformLabel(p.platform)).join(", ")}</Td>
        <Td colSpan={4}>
          <RestoreApp orgId={orgId} app={app} />
        </Td>
      </Tr>
    );
  }
  const chips = channelChips(deployments.data ?? []);
  const cell = (channel: string) =>
    deployments.isPending ? <span className="inline-block h-4 w-16 animate-pulse rounded bg-muted" /> : <Channel chip={chips.find((c) => c.channel === channel)} />;
  return (
    <Tr className="group">
      <Td>
        <div className="flex items-center gap-3">
          <Initial name={app.name} shape="square" className="size-7 rounded-md text-xs" />
          <Link href={routes.app(orgId, app.id)} className="truncate font-medium hover:underline">
            {app.name}
          </Link>
        </div>
      </Td>
      <Td className="text-muted-foreground">{app.platforms.map((p) => platformLabel(p.platform)).join(", ")}</Td>
      <Td>{cell("production")}</Td>
      <Td>{cell("staging")}</Td>
      <Td className="text-right font-medium">{compact(activations)}</Td>
      <Td className="w-10 text-right">
        <AppActionsMenu orgId={orgId} app={app} canEdit={canEdit} canDelete={canDelete} />
      </Td>
    </Tr>
  );
}

function Channel({ chip }: { chip?: ChannelChip }) {
  if (!chip) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className={`size-1.5 rounded-full ${chip.paused ? "bg-warning" : "bg-brand"}`} />
      {chip.paused ? "Paused" : percentLabel(chip.basisPoints)}
      <span className="text-xs text-muted-foreground">{chip.platforms.map(platformLabel).join(", ")}</span>
    </span>
  );
}
