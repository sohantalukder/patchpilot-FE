"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";

import { listOrganizations, organizationsKey } from "../../../../../organization-list-query";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { listStoreActions, listStoreConnections, listStoreReleases, orgKeys } from "../../../queries";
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
  const actions = useQuery({
    queryKey: orgKeys.storeActions(orgId, appId),
    queryFn: () => listStoreActions(orgId, appId),
    refetchInterval: (q) => (q.state.data?.some((a) => busy.has(a.state)) ? 5000 : false),
  });
  const working = actions.data?.some((a) => busy.has(a.state)) ?? false;
  const releases = useQuery({ queryKey: orgKeys.storeReleases(orgId, appId), queryFn: () => listStoreReleases(orgId, appId), refetchInterval: working ? 5000 : false });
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

      <Section id="releases" title="Releases" description="One row per build and track, as the CLI reported it or a sync with a saved key read it. Changes made in the store's own console show after the next sync.">
        {releases.isPending ? (
          <Loading label="Loading store releases…" shape="rows" />
        ) : releases.isError ? (
          <LoadError what="the store releases" onRetry={() => void releases.refetch()} retrying={releases.isFetching} />
        ) : releases.data.length === 0 ? (
          <EmptyState title="No store releases yet.">
            <p>Upload a build from the PatchPilot CLI with your own store key; it shows here once the CLI reports it.</p>
            <div className="mt-4">
              <StoreSetup platforms={platforms} />
            </div>
          </EmptyState>
        ) : (
          <div className="space-y-4">
            <StoreReleases orgId={orgId} appId={appId} releases={releases.data} actionable={actionable} />
            <details className="rounded-xl border bg-card p-4 shadow-xs">
              <summary className="cursor-pointer text-sm font-medium">CLI commands</summary>
              <div className="mt-4">
                <StoreSetup platforms={platforms} />
              </div>
            </details>
          </div>
        )}
      </Section>

      <Section id="approvals" title="Approval requests" description="Production store changes wait here for a second member. Each one expires 7 days after it was asked for.">
        {actions.isPending ? (
          <Loading label="Loading approval requests…" shape="rows" />
        ) : actions.isError ? (
          <LoadError what="the approval requests" onRetry={() => void actions.refetch()} retrying={actions.isFetching} />
        ) : (
          <StoreActions orgId={orgId} appId={appId} actions={actions.data} canApprove={canApproveStore(role)} />
        )}
      </Section>
    </div>
  );
}
