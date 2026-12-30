"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { Initial } from "@patchpilot/ui/initial";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, Section } from "@patchpilot/ui/page";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { api } from "../../../api";
import { formatTimestamp } from "../../../dates";
import { listStyle } from "../../../list-styles";
import { organizationsKey } from "../../../organization-list-query";
import { OrganizationActionsMenu } from "../../../organization-actions-menu";
import { RestoreOrganization } from "../../../restore-organization";
import { roleLabel } from "../../../role-label";
import { routes } from "../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../session";

/** Organizations per page; the API allows up to 200. */
const pageSize = 10;

/** Every organization you belong to, searchable and paged, with a way into each; the one you're in is marked. */
export function YourOrganizations({ currentId }: { currentId: string }) {
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim());
  const pages = usePageTokens(JSON.stringify([query]));
  const orgs = useQuery({
    queryKey: [...organizationsKey, query, pages.token, pageSize],
    queryFn: () => api.organizations.listOrganizations({ pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  useEndSessionOnUnauthenticated(orgs.error);

  let body;
  if (orgs.isPending) body = <Loading label="Loading organizations…" shape="rows" />;
  else if (orgs.isError) body = <LoadError what="your organizations" onRetry={() => void orgs.refetch()} retrying={orgs.isFetching} />;
  else if (orgs.data.organizations.length === 0) body = <EmptyState title="Nothing matches.">Try part of the organization&apos;s name.</EmptyState>;
  else {
    body = (
      <div aria-busy={orgs.isFetching}>
        <ul aria-label="Your organizations" className={listStyle.frame}>
          {orgs.data.organizations.map((o) => {
            const created = formatTimestamp(o.createTime);
            const current = o.id === currentId;
            return (
              <li key={o.id} className="flex items-center gap-3 px-4 py-3">
                <Initial name={o.name} shape="circle" className="size-8 text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{o.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {roleLabel(o.myRole)}
                    {created ? (
                      <>
                        {" "}· Created <time dateTime={created.iso}>{created.text}</time>
                      </>
                    ) : null}
                  </p>
                </div>
                {o.deleteTime ? (
                  <RestoreOrganization org={o} />
                ) : (
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {current ? (
                      <Badge variant="neutral">Current</Badge>
                    ) : (
                      <Link href={routes.org(o.id)} className={buttonClass.secondary} aria-label={`Switch to ${o.name}`}>
                        Switch
                      </Link>
                    )}
                    <OrganizationActionsMenu org={o} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <Pager page={pages.page} nextToken={orgs.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={orgs.isFetching} />
      </div>
    );
  }

  return (
    <Section
      id="your-organizations"
      title="Your organizations"
      description="Each organization has its own apps, members and plan. Your role can differ in each."
      action={<SearchField label="Search organizations" value={search} onChange={setSearch} />}
    >
      {body}
    </Section>
  );
}
