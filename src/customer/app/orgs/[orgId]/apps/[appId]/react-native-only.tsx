"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { EmptyState, Loading, PageHeader } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";

import { frameworkLabel, hasCodeUpdates } from "../../../../framework";
import { routes } from "../../../../routes";
import { getApp, orgKeys } from "../../queries";

/**
 * Shows a code page (Updates, Releases, Runtimes) only for React Native apps. Other apps reach it only by URL, so
 * they get an explanation and a way to Data instead of a 404. Load errors fall through to the page's own handling.
 */
export function ReactNativeOnly({ orgId, appId, title, children }: { orgId: string; appId: string; title: string; children: ReactNode }) {
  const app = useQuery({ queryKey: orgKeys.app(orgId, appId), queryFn: () => getApp(orgId, appId) });
  if (app.isPending) return <Loading label="Loading app…" shape="rows" />;
  if (!app.data || hasCodeUpdates(app.data)) return children;
  return (
    <div className="space-y-6">
      <PageHeader title={title} />
      <EmptyState
        title="Code updates are React Native only."
        action={
          <Link href={routes.appData(orgId, appId)} className={buttonClass.primary}>
            Open Data
          </Link>
        }
      >
        {app.data.name} is a {frameworkLabel(app.data.framework)} app, so it has no code updates, registered builds or runtimes. Ship its
        config, flags and resources with Data, and manage its store releases under Store.
      </EmptyState>
    </div>
  );
}
