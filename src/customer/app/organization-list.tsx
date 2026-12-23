"use client";

import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { CreateOrganizationForm } from "./create-organization-form";
import { formatTimestamp } from "./dates";
import { listOrganizations, organizationsKey } from "./organization-list-query";
import { roleLabel } from "./role-label";
import { useEndSessionOnUnauthenticated } from "./session";

/** The caller's organizations with their role in each, an empty state for new accounts, and the create form. */
export function OrganizationList() {
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  useEndSessionOnUnauthenticated(orgs.error);

  let body;
  if (orgs.isPending) {
    body = (
      <p role="status" className="text-muted-foreground">
        Loading organizations…
      </p>
    );
  } else if (orgs.isError) {
    body = <LoadError what="your organizations" onRetry={() => void orgs.refetch()} retrying={orgs.isFetching} />;
  } else if (orgs.data.length === 0) {
    body = (
      <div className="rounded-lg border border-dashed border-border p-6">
        <p className="font-medium">You&apos;re not in any organization yet.</p>
        <p className="mt-1 max-w-prose text-sm leading-6 text-muted-foreground">
          Create one below to start managing apps and releases. If a teammate invited you, open the invitation link they sent you.
        </p>
      </div>
    );
  } else {
    body = (
      <ul className="divide-y divide-border rounded-lg border border-border bg-card">
        {orgs.data.map((org) => {
          const created = formatTimestamp(org.createTime);
          return (
            <li key={org.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
              <div className="min-w-0">
                <Link href={`/orgs/${encodeURIComponent(org.id)}`} className="break-words font-medium underline-offset-4 hover:underline">
                  {org.name}
                </Link>
                {created ? (
                  <p className="text-sm text-muted-foreground">
                    Created <time dateTime={created.iso}>{created.text}</time>
                  </p>
                ) : null}
              </div>
              <span className="rounded-full border border-border px-2.5 py-0.5 text-sm text-muted-foreground">{roleLabel(org.myRole)}</span>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <section aria-labelledby="organizations-heading">
      <h1 id="organizations-heading" className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
        Organizations
      </h1>
      <div className="mt-6">{body}</div>
      <div className="mt-8">
        <CreateOrganizationForm />
      </div>
    </section>
  );
}
