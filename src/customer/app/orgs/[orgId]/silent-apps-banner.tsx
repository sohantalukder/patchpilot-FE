"use client";

import { useQuery } from "@tanstack/react-query";
import { RadioTower } from "lucide-react";
import Link from "next/link";

import { formatDateTime } from "../../dates";
import { routes } from "../../routes";
import { listSilentApps, orgKeys } from "./queries";

/**
 * A warning when an app with a live rollout stopped hearing from its devices for a day (insights slice 3): telemetry
 * was turned off in a new build, or devices can't reach PatchPilot. Nothing otherwise.
 */
export function SilentAppsBanner({ orgId }: { orgId: string }) {
  const q = useQuery({ queryKey: orgKeys.silentApps(orgId), queryFn: () => listSilentApps(orgId) });
  if (!q.data?.length) return null;
  return (
    <div role="status" className="flex gap-3 rounded-lg border border-warning/30 bg-warning-soft px-4 py-3 text-sm">
      <RadioTower aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
      <div className="min-w-0 space-y-1">
        <p className="font-medium">
          {q.data.length === 1 ? "An app with a live rollout stopped reporting." : `${q.data.length} apps with a live rollout stopped reporting.`}
        </p>
        <ul className="space-y-0.5 text-muted-foreground">
          {q.data.map((a) => {
            const last = formatDateTime(a.lastReportTime);
            return (
              <li key={a.appId}>
                <Link href={routes.appInsights(orgId, a.appId)} className="font-medium text-foreground underline-offset-4 hover:underline">
                  {a.name}
                </Link>
                {last ? (
                  <>
                    : nothing since <time dateTime={last.iso}>{last.text}</time>.
                  </>
                ) : null}
              </li>
            );
          })}
        </ul>
        <p className="text-muted-foreground">A new build may not report: React Native builds need telemetry embedded, and other apps need reportSession() at launch. Or devices can&apos;t reach PatchPilot. Rollouts continue either way.</p>
      </div>
    </div>
  );
}
