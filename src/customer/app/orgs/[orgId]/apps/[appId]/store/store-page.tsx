"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { Pager } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { useQuery } from "@tanstack/react-query";

import { api } from "../../../../../api";
import { listOrganizations, organizationsKey } from "../../../../../organization-list-query";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { listStoreConnections, orgKeys } from "../../../queries";
import { usePagedList } from "../../../use-paged-list";
import { ConnectionCard } from "./connection-card";
import { canApproveStore, canConnectStore, canManageStore, canSetStoreApproval } from "./store-access";
import { StoreActions } from "./store-actions";
import { StoreReleases } from "./store-releases";
import { StoreSetup } from "./store-setup";

const busy = new Set(["approved", "executing"]);

/** The app's store releases on Google Play and App Store Connect, its store keys and production approvals (ADR-0031). */
export function StorePage({ orgId, appId }: { orgId: string; appId: string }) {
  const connections = useQuery({
    queryKey: orgKeys.storeConnections(orgId, appId),
    queryFn: () => listStoreConnections(orgId, appId),
    refetchInterval: (q) => (q.state.data?.connections.some((c) => c.status === "unchecked") ? 3000 : false),
  });
  const actionPages = usePagedList(
    orgKeys.storeActions(orgId, appId),
    async (req) => {
      const d = await api.store.listStoreActions({ organizationId: orgId, appId, ...req });
      return { items: d.actions, next: d.nextPageToken };
    },
    (page) => (page?.items.some((a) => busy.has(a.state)) ? 5000 : false),
  );
  const actions = actionPages.list;
  const working = actions.data?.items.some((a) => busy.has(a.state)) ?? false;
  const releasePages = usePagedList(
    orgKeys.storeReleases(orgId, appId),
    async (req) => {
      const d = await api.store.listStoreReleases({ organizationId: orgId, appId, ...req });
      return { items: d.releases, next: d.nextPageToken };
    },
    () => (working ? 5000 : false),
  );
  const releases = releasePages.list;
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  useEndSessionOnUnauthenticated(connections.error ?? releases.error ?? actions.error);

  const header = <PageHeader title="Store" description="Store builds on Google Play and App Store Connect: their status, rollout and the approvals production changes need." />;

  if (connections.isPending) {
    return (
      <div className="space-y-6">
        {header}
        <Loading label="Loading store settings…" shape="cards" count={2} />
      </div>
    );
  }
  if (connections.isError) {
    const code = rpcCode(connections.error);
    return (
      <div className="space-y-6">
        {header}
        {code === "not_found" || code === "permission_denied" ? (
          <EmptyState title="This app's store releases aren't available to you.">It may not exist, or it belongs to an organization you&apos;re not in.</EmptyState>
        ) : (
          <LoadError what="the store settings" onRetry={() => void connections.refetch()} retrying={connections.isFetching} />
        )}
      </div>
    );
  }

  const { connections: list, keysEnabled } = connections.data;
  const role = orgs.data?.find((o) => o.id === orgId)?.myRole;
  const can = { connect: canConnectStore(role), manage: canManageStore(role), setApproval: canSetStoreApproval(role) };
  const platforms = list.map((c) => c.platform);
  const actionable = can.manage ? list.filter((c) => c.status !== "none").map((c) => c.platform) : [];

  if (list.length === 0) {
    return (
      <div className="space-y-6">
        {header}
        <EmptyState title="This app has no platforms yet.">Add its Android application ID or iOS bundle ID to the app, then its store connections show here.</EmptyState>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {header}

      <Section id="connections" title="Connections" description="Save a store key so PatchPilot can show live status and run rollout actions. Without one, the CLI does everything with your own key.">
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((c) => (
            <ConnectionCard key={c.platform} orgId={orgId} appId={appId} connection={c} keysEnabled={keysEnabled} can={can} />
          ))}
        </div>
      </Section>

      <Section id="releases" title="Releases" description="One row per build and track, as the CLI reported it or a sync with a saved key read it. Changes made in the store's own console show after the next sync."
        action={<SearchField label="Search store releases" value={releasePages.search} onChange={releasePages.setSearch} />}
      >
        <div>
          {releases.isPending ? (
            <Loading label="Loading store releases…" shape="rows" />
          ) : releases.isError ? (
            <LoadError what="the store releases" onRetry={() => void releases.refetch()} retrying={releases.isFetching} />
          ) : releases.data.items.length === 0 && releasePages.query ? (
            <EmptyState title="Nothing matches.">Try a version or build, a track like “production”, a status, or “ios” or “android”.</EmptyState>
          ) : releases.data.items.length === 0 ? (
            <EmptyState title="No store releases yet.">
              <p>Upload a build from the PatchPilot CLI with your own store key; it shows here once the CLI reports it.</p>
              <div className="mt-4">
                <StoreSetup platforms={platforms} />
              </div>
            </EmptyState>
          ) : (
            <div className="space-y-4" aria-busy={releases.isFetching}>
              <StoreReleases orgId={orgId} appId={appId} releases={releases.data.items} actionable={actionable} />
              <Pager page={releasePages.pages.page} nextToken={releases.data.next} onPrevious={releasePages.pages.previous} onNext={releasePages.pages.next} busy={releases.isFetching} />
              <details className="rounded-xl border bg-card p-4 shadow-xs">
                <summary className="cursor-pointer text-sm font-medium">CLI commands</summary>
                <div className="mt-4">
                  <StoreSetup platforms={platforms} />
                </div>
              </details>
            </div>
          )}
        </div>
      </Section>

      <Section id="approvals" title="Approval requests" description="Production store changes wait here for a second member. Each one expires 7 days after it was asked for."
        action={<SearchField label="Search store changes" value={actionPages.search} onChange={actionPages.setSearch} />}
      >
        <div>
          {actions.isPending ? (
            <Loading label="Loading approval requests…" shape="rows" />
          ) : actions.isError ? (
            <LoadError what="the approval requests" onRetry={() => void actions.refetch()} retrying={actions.isFetching} />
          ) : actions.data.items.length === 0 && actionPages.query ? (
            <EmptyState title="Nothing matches.">Try a change like “promote” or “halt”, a state like “succeeded”, or “ios” or “android”.</EmptyState>
          ) : (
            <div aria-busy={actions.isFetching}>
              <StoreActions orgId={orgId} appId={appId} actions={actions.data.items} canApprove={canApproveStore(role)} />
              <Pager page={actionPages.pages.page} nextToken={actions.data.next} onPrevious={actionPages.pages.previous} onNext={actionPages.pages.next} busy={actions.isFetching} />
            </div>
          )}
        </div>
      </Section>
    </div>
  );
}
