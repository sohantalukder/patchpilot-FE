"use client";

import { Platform, type StoreRelease } from "@patchpilot/api/customer";
import { buttonVariants } from "@patchpilot/ui/components/button";
import { Badge } from "@patchpilot/ui/components/badge";
import { useState } from "react";

import { formatRelative } from "../../../../../dates";
import { platformLabel } from "../../../app-rules";
import { DataTable, Td, Th, Tr } from "../data-table";
import { ActionDialog } from "./action-dialog";
import { opLabel, opsFor, reachLabel, releaseStatus, reviewLabel, sourceLabel, trackLabel, type StoreOp } from "./store-rules";

type Props = {
  orgId: string;
  appId: string;
  releases: StoreRelease[];
  /** Platforms whose releases this member can act on: a saved key and store.manage. */
  actionable: Platform[];
};

/** The app's store releases, most recently changed first, filterable by platform, with the actions each one allows. */
export function StoreReleases({ orgId, appId, releases, actionable }: Props) {
  const platforms = [...new Set(releases.map((r) => r.platform))].sort();
  const [filter, setFilter] = useState<Platform | "all">("all");
  const [acting, setActing] = useState<{ release: StoreRelease; op: StoreOp }>();
  const shown = filter === "all" ? releases : releases.filter((r) => r.platform === filter);
  const withActions = actionable.length > 0;

  return (
    <div className="space-y-3">
      {platforms.length > 1 ? (
        <div role="group" aria-label="Show platform" className="inline-flex rounded-lg border bg-card p-0.5 text-sm">
          {(["all", ...platforms] as const).map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={filter === p}
              onClick={() => setFilter(p)}
              className={`h-8 cursor-pointer rounded-md px-3 font-medium ${filter === p ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {p === "all" ? "All" : platformLabel(p)}
            </button>
          ))}
        </div>
      ) : null}
      <DataTable
        minWidth={withActions ? "60rem" : "48rem"}
        head={
          <>
            <Th>Version</Th>
            <Th>Track</Th>
            <Th>Status</Th>
            <Th>Rollout</Th>
            <Th>Review</Th>
            <Th>Updated</Th>
            {withActions ? <Th className="text-right">Actions</Th> : null}
          </>
        }
      >
        {shown.map((r) => {
          const status = releaseStatus(r.status);
          const updated = formatRelative(r.updateTime);
          const ops = actionable.includes(r.platform) ? opsFor(r) : [];
          return (
            <Tr key={r.id}>
              <Td>
                <span className="font-medium">{r.version}</span> <span className="font-mono text-[13px] text-muted-foreground">({r.build})</span>
                <span className="block text-xs text-muted-foreground">{platformLabel(r.platform)}</span>
              </Td>
              <Td>{trackLabel(r.track)}</Td>
              <Td>
                <Badge variant={status.tone}>{status.label}</Badge>
              </Td>
              <Td className="whitespace-nowrap">{reachLabel(r) || <span className="text-muted-foreground">—</span>}</Td>
              <Td>{r.reviewState ? reviewLabel(r.reviewState) : <span className="text-muted-foreground">—</span>}</Td>
              <Td className="whitespace-nowrap text-muted-foreground">
                {updated ? (
                  <time dateTime={updated.iso} title={updated.full}>
                    {updated.text}
                  </time>
                ) : null}
                {` · ${sourceLabel(r.source)}`}
              </Td>
              {withActions ? (
                <Td className="text-right">
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {ops.map((op) => (
                      <button key={op} type="button" className={buttonVariants({ variant: "outline", size: "sm" })} onClick={() => setActing({ release: r, op })}>
                        {opLabel(op, r.platform)}
                      </button>
                    ))}
                  </div>
                </Td>
              ) : null}
            </Tr>
          );
        })}
      </DataTable>
      {acting ? <ActionDialog orgId={orgId} appId={appId} release={acting.release} op={acting.op} onClose={() => setActing(undefined)} /> : null}
    </div>
  );
}
