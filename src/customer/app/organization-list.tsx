"use client";

import { Initial } from "@patchpilot/ui/initial";
import { Badge } from "@patchpilot/ui/components/badge";
import { EmptyState, PageHeader, Section, panelClass, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { CreateOrganizationForm } from "./create-organization-form";
import { OrganizationActionsMenu } from "./organization-actions-menu";
import { RestoreOrganization } from "./restore-organization";
import { api } from "./api";
import { formatTimestamp } from "./dates";
import { organizationsKey } from "./organization-list-query";
import { roleLabel } from "./role-label";
import { routes } from "./routes";
import { useEndSessionOnUnauthenticated } from "./session";

/** Organizations per page; the API allows up to 200. */
const pageSize = 50;

/** The caller's organizations by name as cards with their role in each, searchable, an empty state for new accounts, and the create form. */
export function OrganizationList() {
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim());
  const pages = usePageTokens(JSON.stringify([query]));
  const orgs = useQuery({
    queryKey: [...organizationsKey, query, pages.token],
    queryFn: () => api.organizations.listOrganizations({ pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  useEndSessionOnUnauthenticated(orgs.error);

  let body;
  if (orgs.isPending) {
    body = (
      <Loading label="Loading organizations…" shape="cards" />
    );
  } else if (orgs.isError) {
    body = <LoadError what="your organizations" onRetry={() => void orgs.refetch()} retrying={orgs.isFetching} />;
  } else if (orgs.data.organizations.length === 0 && !query) {
    body = (
      <EmptyState title="You're not in any organization yet.">
        Create one below to start managing apps and releases. If a teammate invited you, open the invitation link they sent you.
      </EmptyState>
    );
  } else {
    body = (
      <div className="space-y-4">
        <div className="flex justify-end">
          <SearchField label="Search organizations" value={search} onChange={setSearch} />
        </div>
        {orgs.data.organizations.length === 0 ? (
          <EmptyState title="Nothing matches.">Try part of the organization&apos;s name.</EmptyState>
        ) : (
          <div aria-busy={orgs.isFetching}>
            <ul aria-label="Your organizations" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {orgs.data.organizations.map((org) => {
                const created = formatTimestamp(org.createTime);
                return (
                  <li key={org.id} className={`group relative p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-md ${panelClass}`}>
                    <div className="flex items-start justify-between gap-3">
                      <Initial name={org.name} shape="circle" className="size-10 text-sm" />
                      {org.deleteTime ? <RestoreOrganization org={org} /> : <OrganizationActionsMenu org={org} />}
                    </div>
                    {org.deleteTime ? (
                      <p className="mt-4 truncate font-semibold">{org.name}</p>
                    ) : (
                      <Link href={routes.org(org.id)} className="mt-4 block truncate font-semibold after:absolute after:inset-0 after:rounded-xl">
                        {org.name}
                      </Link>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      <Badge variant="neutral">{roleLabel(org.myRole)}</Badge>
                      {created ? (
                        <span>
                          Created <time dateTime={created.iso}>{created.text}</time>
                        </span>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
            <Pager page={pages.page} nextToken={orgs.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={orgs.isFetching} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <PageHeader title="Organizations" description="Open an organization to see its apps, members and API tokens." />
      {body}
      <Section id="create-org" title="Create an organization" description="You'll be its owner and can invite teammates.">
        <CreateOrganizationForm />
      </Section>
    </div>
  );
}
