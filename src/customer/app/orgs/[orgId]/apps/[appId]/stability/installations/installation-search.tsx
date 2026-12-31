"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useId, useState } from "react";

import { api } from "../../../../../../api";
import { formatRelative } from "../../../../../../dates";
import { listStyle } from "../../../../../../list-styles";
import { listOrganizations, organizationsKey } from "../../../../../../organization-list-query";
import { canReadSensitiveMonitoring } from "../../../../../../permissions";
import { routes } from "../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { orgKeys } from "../../../../queries";
import { installationQuery, isShortId, platformName } from "../issue-rules";
import { MonitoringLoadState } from "../monitoring-load-state";
import { StabilityNav } from "../stability-nav";

/**
 * Sessions and devices: find an installation by the short ID an issue's event shows, or (for roles that see them)
 * by a user ID hash, then open its sessions, errors and logs.
 */
export function InstallationSearch({ orgId, appId }: { orgId: string; appId: string }) {
  const id = useId();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string>();
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const role = orgs.data?.find((o) => o.id === orgId)?.myRole;
  const sensitive = role !== undefined && canReadSensitiveMonitoring(role);
  const found = useQuery({
    queryKey: [...orgKeys.monitoredInstallations(orgId, appId), "find", query],
    queryFn: () => api.monitoring.findInstallations({ organizationId: orgId, appId, query }),
    enabled: query !== "",
  });
  useEndSessionOnUnauthenticated(found.error);

  let results;
  if (!query) {
    results = null;
  } else if (found.isPending) {
    results = <Loading label="Searching installations…" count={2} />;
  } else if (found.isError) {
    results = <MonitoringLoadState error={found.error} what="the installations" missing="No installation matches." onRetry={() => void found.refetch()} retrying={found.isFetching} />;
  } else if (found.data.installations.length === 0) {
    results = <EmptyState title="No installation matches.">Check the ID on the issue&apos;s event. Installations whose records were all deleted no longer appear.</EmptyState>;
  } else {
    results = (
      <ul aria-label="Installations" className={listStyle.frame}>
        {found.data.installations.map((m) => {
          const seen = formatRelative(m.lastSeenTime);
          return (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
              {isShortId(m.id) ? (
                <Link href={routes.appInstallation(orgId, appId, m.id)} className="font-mono text-[13px] font-medium underline-offset-4 hover:underline">
                  {m.id}
                </Link>
              ) : (
                <span className="font-mono text-[13px]">{m.id}</span>
              )}
              <span className="text-muted-foreground">
                {platformName(m.platform)}
                {m.appVersion ? <> · <span className="font-mono text-[13px]">{m.appVersion}</span></> : null}
                {seen ? (
                  <>
                    {" · last seen "}
                    <time dateTime={seen.iso} title={seen.full}>
                      {seen.text}
                    </time>
                  </>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Sessions and devices"
        description="One installation's sessions, errors and logs, in order. Find it by the short ID an issue's event shows."
        actions={<StabilityNav orgId={orgId} appId={appId} current="installations" />}
      />
      <Section id="find" title="Find an installation" description={sensitive ? "A short ID, or a user ID hash; looking up a user ID hash is recorded in the audit log." : "8 to 16 characters of a short ID."}>
        <form
          role="search"
          className="flex flex-wrap items-start gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const q = installationQuery(text, sensitive);
            setError("error" in q ? q.error : undefined);
            if ("query" in q) setQuery(q.query);
          }}
        >
          <label htmlFor={id} className="sr-only">
            Short ID{sensitive ? " or user ID hash" : ""}
          </label>
          <input
            id={id}
            value={text}
            maxLength={64}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => setText(e.target.value)}
            placeholder={sensitive ? "Short ID or user ID hash" : "Short ID"}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            className="h-9 w-full max-w-sm rounded-md border border-input bg-background px-3 font-mono text-[13px] shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive"
          />
          <button type="submit" className={buttonClass.primary}>
            Find
          </button>
          {error ? (
            <p id={`${id}-error`} role="alert" className="w-full text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </form>
        {results ? <div className="mt-4">{results}</div> : null}
      </Section>
    </div>
  );
}
