"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { useEndSessionOnUnauthenticated } from "../../session";
import { platformLabel } from "./app-rules";
import { listApps, orgKeys } from "./queries";
import { RegisterAppForm } from "./register-app-form";

/** The organization's apps; owners and admins can register one. */
export function AppsSection({ orgId, canRegister }: { orgId: string; canRegister: boolean }) {
  const apps = useQuery({ queryKey: orgKeys.apps(orgId), queryFn: () => listApps(orgId) });
  useEndSessionOnUnauthenticated(apps.error);
  const [registering, setRegistering] = useState(false);

  let body;
  if (apps.isPending) {
    body = (
      <p role="status" className="text-muted-foreground">
        Loading apps…
      </p>
    );
  } else if (apps.isError) {
    body = <LoadError what="the apps" onRetry={() => void apps.refetch()} retrying={apps.isFetching} />;
  } else if (apps.data.length === 0) {
    body = (
      <div className="rounded-lg border border-dashed border-border p-6">
        <p className="font-medium">No apps yet.</p>
        <p className="mt-1 max-w-prose text-sm leading-6 text-muted-foreground">
          {canRegister
            ? "Register your React Native app to start recording its store builds."
            : "An owner or admin registers apps. Once they do, they appear here."}
        </p>
      </div>
    );
  } else {
    body = (
      <ul className="divide-y divide-border rounded-lg border border-border bg-card">
        {apps.data.map((app) => (
          <li key={app.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
            <div className="min-w-0">
              <Link
                href={`/orgs/${encodeURIComponent(orgId)}/apps/${encodeURIComponent(app.id)}`}
                className="break-words font-medium underline-offset-4 hover:underline"
              >
                {app.name}
              </Link>
              <p className="font-mono text-sm text-muted-foreground">{app.slug}</p>
            </div>
            <ul aria-label={`Platforms of ${app.name}`} className="flex flex-wrap gap-2">
              {app.platforms.map((p) => (
                <li key={p.platform} className="rounded-full border border-border px-2.5 py-0.5 text-sm text-muted-foreground">
                  {platformLabel(p.platform)}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section aria-labelledby="apps-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="apps-heading" className="font-heading text-lg font-semibold">
          Apps
        </h2>
        {canRegister && !registering ? (
          <button type="button" onClick={() => setRegistering(true)} className={buttonClass.secondary}>
            Register app
          </button>
        ) : null}
      </div>
      {registering ? <RegisterAppForm orgId={orgId} onClose={() => setRegistering(false)} /> : null}
      {body}
    </section>
  );
}
