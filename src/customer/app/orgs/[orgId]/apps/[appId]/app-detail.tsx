"use client";

import { Role } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { Initial } from "@patchpilot/ui/initial";
import { EmptyState, Section, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Database, Rocket } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { hasCodeUpdates } from "../../../../framework";
import { listOrganizations, organizationsKey } from "../../../../organization-list-query";
import { canManage } from "../../../../permissions";
import { routes } from "../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { AppActionsMenu } from "../../app-actions-menu";
import { platformLabel } from "../../app-rules";
import { getApp, listDeployments, orgKeys } from "../../queries";
import { ActivityList } from "./activity-list";
import { ChannelList } from "./channel-list";
import { FleetStrip } from "./fleet-strip";
import { CountrySetting } from "./country-setting";
import { FrameworkSetting } from "./framework-setting";
import { ReleasesTable } from "./releases-table";
import { DataSetup } from "./data-setup";
import { StoreSummary } from "./store/store-summary";

const viewAll = "inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground";

/**
 * The app's overview, channel first: what each channel serves on each platform with its health and controls, then
 * what each store serves, the fleet's numbers, store releases and recent deployments. Apps that aren't React Native have no code updates, so
 * they skip the fleet and releases and lead to Data.
 */
export function AppDetail({ orgId, appId }: { orgId: string; appId: string }) {
  const app = useQuery({ queryKey: orgKeys.app(orgId, appId), queryFn: () => getApp(orgId, appId) });
  const deployments = useQuery({ queryKey: orgKeys.deployments(orgId, appId), queryFn: () => listDeployments(orgId, appId) });
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const router = useRouter();
  useEndSessionOnUnauthenticated(app.error ?? deployments.error);

  if (app.isPending) {
    return (
      <Loading label="Loading app…" shape="text" />
    );
  }
  if (app.isError) {
    const code = rpcCode(app.error);
    if (code === "not_found" || code === "permission_denied") {
      return (
        <div className="mx-auto max-w-xl">
          <h1 className="sr-only">App not found</h1>
          <EmptyState
            title="App not found."
            action={
              <Link href={routes.org(orgId)} className="font-medium text-foreground underline">
                Back to the organization
              </Link>
            }
          >
            It may not exist, or it belongs to an organization you&apos;re not in.
          </EmptyState>
        </div>
      );
    }
    return <LoadError what="this app" onRetry={() => void app.refetch()} retrying={app.isFetching} />;
  }

  const a = app.data;
  const code = hasCodeUpdates(a);
  const myRole = orgs.data?.find((o) => o.id === orgId)?.myRole;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-4 border-b pb-6">
        <Initial name={a.name} shape="square" className="size-14 rounded-xl text-lg" />
        <div className="min-w-0 flex-1 basis-56">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">{a.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <span>{a.platforms.map((p) => platformLabel(p.platform)).join(", ") || "No platforms"}</span>
            <span aria-hidden>·</span>
            <span className="font-mono text-[13px]">{a.slug}</span>
            <span aria-hidden>·</span>
            <span>
              {a.channels.length} {a.channels.length === 1 ? "channel" : "channels"}
            </span>
          </p>
        </div>
        <AppActionsMenu
          orgId={orgId}
          app={a}
          canEdit={!!myRole && canManage(myRole)}
          canDelete={myRole === Role.OWNER}
          onAppPage
          open={code ? { href: routes.appUpdates(orgId, appId), label: "Deploy an update", icon: Rocket } : { href: routes.appData(orgId, appId), label: "Open Data", icon: Database }}
          onDeleted={() => router.push(routes.org(orgId))}
        />
      </div>

      {!code && deployments.data?.length === 0 ? (
        <Section id="get-started" title="Get started" description="Ship config, flags and resources to this app from the PatchPilot CLI. Pick a platform; each store build needs its own embedded file.">
          <DataSetup app={a} />
        </Section>
      ) : null}

      <Section id="channels" title="Channels" description="What each channel serves on each platform now. Owners choose which channels need a second member's approval.">
        {deployments.isError ? (
          <LoadError what="the deployments" onRetry={() => void deployments.refetch()} retrying={deployments.isFetching} />
        ) : deployments.isPending ? (
          <Loading label="Loading channels…" shape="rows" />
        ) : (
          <ChannelList orgId={orgId} app={a} deployments={deployments.data} isOwner={myRole === Role.OWNER} />
        )}
      </Section>

      <StoreSummary orgId={orgId} appId={appId} />

      <Section id="fleet" title="Fleet" description="Installations reporting telemetry, counted once a day; a reinstall counts as new.">
        <FleetStrip orgId={orgId} app={a} deployments={deployments.data ?? []} />
      </Section>

      <div className={code ? "grid gap-8 lg:grid-cols-2" : undefined}>
        {code ? (
          <Section
            id="releases"
            title="Releases"
            description="Store builds, each with the latest update for its runtime."
            action={
              <Link href={routes.appReleases(orgId, appId)} className={viewAll}>
                All releases <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            }
          >
            <ReleasesTable orgId={orgId} appId={appId} limit={5} />
          </Section>
        ) : null}
        <Section
          id="activity"
          title="Recent activity"
          description="Deployments, newest first."
          action={
            <Link href={routes.appDeployments(orgId, appId)} className={viewAll}>
              All deployments <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          }
        >
          <ActivityList orgId={orgId} appId={appId} deployments={deployments.data ?? []} />
        </Section>
      </div>

      <Section id="framework" title="Framework" description="Code updates, registered builds and runtimes are for React Native apps. Every framework can use Data and store releases.">
        <FrameworkSetting key={a.framework} orgId={orgId} app={a} canEdit={!!myRole && canManage(myRole)} />
      </Section>

      <Section
        id="country"
        title="Country"
        description="Device events record the country they came from: the server looks the address up in a local file, keeps the two-letter code and drops the address. While this is on, declare approximate location in your store privacy labels."
      >
        <CountrySetting orgId={orgId} app={a} canEdit={!!myRole && canManage(myRole)} />
      </Section>
    </div>
  );
}
