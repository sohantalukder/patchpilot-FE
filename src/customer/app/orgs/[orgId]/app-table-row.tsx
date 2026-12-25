"use client";

import type { App } from "@patchpilot/api/customer";
import { Initial } from "@patchpilot/ui/initial";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { routes } from "../../routes";
import { platformLabel } from "./app-rules";
import { percentLabel } from "./apps/[appId]/deployment-rules";
import { Td, Tr } from "./apps/[appId]/data-table";
import { channelChips, compact, type ChannelChip } from "./overview-rules";
import { listDeployments, orgKeys } from "./queries";

/** One app in the organization's table: production and staging at a glance, and this month's activations. */
export function AppTableRow({ orgId, app, activations }: { orgId: string; app: App; activations: bigint }) {
  const deployments = useQuery({ queryKey: orgKeys.deployments(orgId, app.id), queryFn: () => listDeployments(orgId, app.id) });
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
      <Td className="w-8 text-right">
        <ChevronRight aria-hidden className="ml-auto size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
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
