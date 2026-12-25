"use client";

import { Initial } from "@patchpilot/ui/initial";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Badge } from "@patchpilot/ui/components/badge";
import { EmptyState, Section, panelClass, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { routes } from "../../routes";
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
      <Loading label="Loading apps…" shape="cards" />
    );
  } else if (apps.isError) {
    body = <LoadError what="the apps" onRetry={() => void apps.refetch()} retrying={apps.isFetching} />;
  } else if (apps.data.length === 0) {
    body = (
      <EmptyState title="No apps yet.">
        {canRegister
          ? "Register your React Native app to start recording its store builds."
          : "An owner or admin registers apps. Once they do, they appear here."}
      </EmptyState>
    );
  } else {
    body = (
      <ul aria-label="Apps" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {apps.data.map((app) => (
          <li key={app.id} className={`group relative p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-md ${panelClass}`}>
            <div className="flex items-start justify-between gap-3">
              <Initial name={app.name} shape="square" className="size-10 text-sm" />
              <ArrowUpRight aria-hidden className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </div>
            <Link href={routes.app(orgId, app.id)} className="mt-4 block truncate font-semibold after:absolute after:inset-0 after:rounded-xl">
              {app.name}
            </Link>
            <p className="truncate font-mono text-xs text-muted-foreground">{app.slug}</p>
            <div className="mt-4">
              <ul aria-label={`Platforms of ${app.name}`} className="flex flex-wrap gap-1.5">
                {app.platforms.map((p) => (
                  <li key={p.platform}>
                    <Badge variant="neutral">{platformLabel(p.platform)}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Section
      id="apps"
      title="Apps"
      description="Each app has its own channels, store releases, updates and deployments."
      action={
        canRegister && !registering ? (
          <button type="button" onClick={() => setRegistering(true)} className={buttonClass.primary}>
            <Plus aria-hidden />
            Register app
          </button>
        ) : null
      }
    >
      <div className="space-y-4">
        {registering ? <RegisterAppForm orgId={orgId} onClose={() => setRegistering(false)} /> : null}
        {body}
      </div>
    </Section>
  );
}
