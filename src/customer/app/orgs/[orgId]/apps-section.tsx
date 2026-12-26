"use client";

import { EmptyState, Section, Loading } from "@patchpilot/ui/page";
import { SelectField } from "@patchpilot/ui/select-field";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useState } from "react";

import { useEndSessionOnUnauthenticated } from "../../session";
import { AppTableRow } from "./app-table-row";
import { DataTable, Th } from "./apps/[appId]/data-table";
import { visibleApps, type AppSort, type PlatformFilter } from "./overview-rules";
import { listApps, orgKeys } from "./queries";
import { RegisterAppForm } from "./register-app-form";

/** The organization's apps as a dense list with search, a platform filter and sorting; the registration form opens above it. */
export function AppsSection(props: {
  orgId: string;
  canRegister: boolean;
  activations: Map<string, bigint>;
  /** Whether the registration form is open; the page header's button opens it. */
  registering: boolean;
  onRegistering: (open: boolean) => void;
}) {
  const { orgId, canRegister, activations, registering, onRegistering: setRegistering } = props;
  const apps = useQuery({ queryKey: orgKeys.apps(orgId), queryFn: () => listApps(orgId) });
  useEndSessionOnUnauthenticated(apps.error);
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState<PlatformFilter>("all");
  const [sort, setSort] = useState<AppSort>("name");

  let body;
  if (apps.isPending) {
    body = <Loading label="Loading apps…" shape="cards" />;
  } else if (apps.isError) {
    body = <LoadError what="the apps" onRetry={() => void apps.refetch()} retrying={apps.isFetching} />;
  } else if (apps.data.length === 0) {
    body = (
      <EmptyState title="No apps yet.">
        {canRegister
          ? "Register your app to ship signed code updates (React Native) or config, flags and files (any framework)."
          : "An owner or admin registers apps. Once they do, they appear here."}
      </EmptyState>
    );
  } else {
    const shown = visibleApps(apps.data, search, platform, sort, activations);
    body = (
      <>
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-48 flex-1 sm:max-w-72">
            <span className="sr-only">Search apps</span>
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search apps"
              className="h-8 w-full rounded-md border bg-background pr-3 pl-9 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            />
          </label>
          <SelectField label="Platform" hideLabel value={platform} onValueChange={(v) => setPlatform(v as PlatformFilter)} triggerClassName="h-8 w-36 text-[13px]"
            options={[{ value: "all", label: "All platforms" }, { value: "android", label: "Android" }, { value: "ios", label: "iOS" }]} />
          <SelectField label="Sort" hideLabel value={sort} onValueChange={(v) => setSort(v as AppSort)} triggerClassName="h-8 w-44 text-[13px]"
            options={[{ value: "name", label: "Sort by name" }, { value: "newest", label: "Newest first" }, { value: "activations", label: "Most activations" }]} />
        </div>
        {shown.length === 0 ? (
          <EmptyState title="No apps match.">Clear the search or pick another platform.</EmptyState>
        ) : (
          <DataTable
            minWidth="44rem"
            head={
              <>
                <Th>App</Th>
                <Th>Platforms</Th>
                <Th>Production</Th>
                <Th>Staging</Th>
                <Th className="text-right">Activations this month</Th>
                <Th>
                  <span className="sr-only">Open</span>
                </Th>
              </>
            }
          >
            {shown.map((app) => (
              <AppTableRow key={app.id} orgId={orgId} app={app} activations={activations.get(app.id) ?? 0n} />
            ))}
          </DataTable>
        )}
      </>
    );
  }

  return (
    <Section
      id="apps"
      title="Apps"
      description="What production and staging serve now, as a share of devices. Open an app for its channels, releases and health."
    >
      <div className="space-y-4">
        {registering ? <RegisterAppForm orgId={orgId} onClose={() => setRegistering(false)} /> : null}
        {body}
      </div>
    </Section>
  );
}
