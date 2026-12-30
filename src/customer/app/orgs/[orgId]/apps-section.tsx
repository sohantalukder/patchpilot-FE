"use client";

import { Platform } from "@patchpilot/api/customer";
import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { EmptyState, Section, Loading } from "@patchpilot/ui/page";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { SelectField } from "@patchpilot/ui/select-field";
import { LoadError } from "@patchpilot/ui/load-error";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { api } from "../../api";
import { useEndSessionOnUnauthenticated } from "../../session";
import { AppTableRow } from "./app-table-row";
import { DataTable, Th } from "./apps/[appId]/data-table";
import { orgKeys } from "./queries";
import { RegisterAppForm } from "./register-app-form";

type PlatformFilter = "all" | "android" | "ios";

const platformValue: Record<PlatformFilter, Platform> = { all: Platform.UNSPECIFIED, android: Platform.ANDROID, ios: Platform.IOS };

/** Apps per page; the API allows up to 200. */
const pageSize = 50;

/** The organization's apps by name, a page at a time, with search and a platform filter; the registration form opens above it. */
export function AppsSection(props: {
  orgId: string;
  canRegister: boolean;
  /** Owners delete and restore apps. */
  isOwner?: boolean;
  activations: Map<string, bigint>;
  /** Whether the registration form is open; the page header's button opens it. */
  registering: boolean;
  onRegistering: (open: boolean) => void;
}) {
  const { orgId, canRegister, isOwner = false, activations, registering, onRegistering: setRegistering } = props;
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState<PlatformFilter>("all");
  const query = useDebouncedValue(search.trim());
  const pages = usePageTokens(JSON.stringify([query, platform]));
  const apps = useQuery({
    queryKey: [...orgKeys.apps(orgId), query, platform, pages.token],
    queryFn: () => api.apps.listApps({ organizationId: orgId, pageSize, pageToken: pages.token, search: query, platform: platformValue[platform] }),
    placeholderData: keepPreviousData,
  });
  useEndSessionOnUnauthenticated(apps.error);
  const filtered = query !== "" || platform !== "all";

  let body;
  if (apps.isPending) {
    body = <Loading label="Loading apps…" shape="cards" />;
  } else if (apps.isError) {
    body = <LoadError what="the apps" onRetry={() => void apps.refetch()} retrying={apps.isFetching} />;
  } else if (apps.data.apps.length === 0 && !filtered) {
    body = (
      <EmptyState title="No apps yet.">
        {canRegister
          ? "Register your app to ship signed code updates (React Native), or config, flags, files and store releases (any framework)."
          : "An owner or admin registers apps. Once they do, they appear here."}
      </EmptyState>
    );
  } else {
    body = (
      <>
        {apps.data.apps.length === 0 ? (
          <EmptyState title="Nothing matches.">Clear the search or pick another platform.</EmptyState>
        ) : (
          <div aria-busy={apps.isFetching}>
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
                    <span className="sr-only">Actions</span>
                  </Th>
                </>
              }
            >
              {apps.data.apps.map((app) => (
                <AppTableRow key={app.id} orgId={orgId} app={app} activations={activations.get(app.id) ?? 0n} canEdit={canRegister} canDelete={isOwner} />
              ))}
            </DataTable>
            <Pager page={pages.page} nextToken={apps.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={apps.isFetching} />
          </div>
        )}
      </>
    );
  }

  return (
    <Section
      id="apps"
      title="Apps"
      description="What production and staging serve now, as a share of devices. Open an app for its channels, releases and health."
      action={
        <>
          <SelectField label="Platform" hideLabel value={platform} onValueChange={(v) => setPlatform(v as PlatformFilter)} triggerClassName="h-8 w-36 text-[13px]"
            options={[{ value: "all", label: "All platforms" }, { value: "android", label: "Android" }, { value: "ios", label: "iOS" }]} />
          <SearchField label="Search apps" value={search} onChange={setSearch} />
        </>
      }
    >
      <div className="space-y-4">
        {registering ? <RegisterAppForm orgId={orgId} onClose={() => setRegistering(false)} /> : null}
        {body}
      </div>
    </Section>
  );
}
