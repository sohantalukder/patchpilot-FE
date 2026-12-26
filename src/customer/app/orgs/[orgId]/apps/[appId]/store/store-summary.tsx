"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { Section, panelClass } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { routes } from "../../../../../routes";
import { listStoreReleases, orgKeys } from "../../../queries";
import { reachLabel, releaseStatus, storeName, summaryReleases, trackLabel } from "./store-rules";

/** "In the stores" on the app overview: each platform's leading store release. Hidden until one is recorded or on error. */
export function StoreSummary({ orgId, appId }: { orgId: string; appId: string }) {
  const releases = useQuery({ queryKey: orgKeys.storeReleases(orgId, appId), queryFn: () => listStoreReleases(orgId, appId) });
  const shown = releases.data ? summaryReleases(releases.data) : [];
  if (shown.length === 0) return null;
  return (
    <Section
      id="stores"
      title="In the stores"
      description="What each store serves now, as the CLI reported it or the last sync read it."
      action={
        <Link href={routes.appStore(orgId, appId)} className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          Store <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      }
    >
      <ul className="grid gap-4 sm:grid-cols-2">
        {shown.map((r) => {
          const status = releaseStatus(r.status);
          const reach = reachLabel(r);
          return (
            <li key={r.id} className={`${panelClass} p-4`}>
              <p className="text-xs text-muted-foreground">{storeName(r.platform)}</p>
              <p className="mt-1 flex flex-wrap items-center gap-2">
                <span className="text-lg font-semibold tabular-nums">{r.version}</span>
                <span className="font-mono text-[13px] text-muted-foreground">({r.build})</span>
                <Badge variant={status.tone}>{status.label}</Badge>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {trackLabel(r.track)}
                {reach ? ` · ${reach}` : ""}
              </p>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
