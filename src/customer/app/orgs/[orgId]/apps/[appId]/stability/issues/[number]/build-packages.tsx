"use client";

import { rpcCode } from "@patchpilot/api/errors";
import type { IssueEvent } from "@patchpilot/api/customer";
import { LoadError } from "@patchpilot/ui/load-error";
import { Loading } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { api } from "../../../../../../../api";
import { orgKeys } from "../../../../../queries";
import { DeviceText } from "../../device-text";
import { SectionCard } from "./event-sections";

/**
 * The packages the event's build was made with, as its CI uploaded them with `patchpilot monitor packages`, with a
 * search. A build without a list says how to upload one.
 */
export function BuildPackages({ orgId, appId, event }: { orgId: string; appId: string; event: Pick<IssueEvent, "platform" | "appVersion" | "appBuild"> }) {
  const [text, setText] = useState("");
  const build = { platform: event.platform, appVersion: event.appVersion, appBuild: event.appBuild };
  const known = Boolean(build.appVersion && build.appBuild);
  const packages = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "packages", build],
    queryFn: () => api.monitoring.getBuildPackages({ organizationId: orgId, appId, ...build }),
    enabled: known,
    retry: (n, e) => rpcCode(e) !== "not_found" && n < 2,
  });
  const list = packages.data?.packages ?? [];
  const needle = text.trim().toLowerCase();
  const shown = list.filter((p) => needle === "" || p.name.toLowerCase().includes(needle));
  const missing = !known || rpcCode(packages.error) === "not_found";
  return (
    <SectionCard
      id="packages"
      title="Packages"
      meta={list.length ? `${list.length}` : undefined}
      tools={
        list.length > 10 ? (
          <input
            aria-label="Search packages"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search packages"
            className="h-7 w-44 rounded-md border border-input bg-background px-2 text-xs"
          />
        ) : null
      }
    >
      {missing ? (
        <div className="space-y-2 px-4 py-3 text-sm text-muted-foreground">
          <p>
            No packages were uploaded for {build.appVersion || "this version"} ({build.appBuild || "unknown build"}). Add this to the build&apos;s CI after the
            lockfiles are final:
          </p>
          <pre className="overflow-x-auto rounded-md border bg-background px-3 py-2 font-mono text-xs text-foreground">
            patchpilot monitor packages --platform {build.platform || "android"} --app-version {build.appVersion || "<version>"} --app-build{" "}
            {build.appBuild || "<build>"} --lockfile pubspec.lock
          </pre>
        </div>
      ) : packages.isPending ? (
        <Loading label="Loading packages…" shape="rows" />
      ) : packages.isError ? (
        <div className="p-4">
          <LoadError what="the packages" onRetry={() => void packages.refetch()} retrying={packages.isFetching} />
        </div>
      ) : (
        <ul aria-label="Packages" className="grid gap-x-6 px-4 py-2 font-mono text-xs sm:grid-cols-2 xl:grid-cols-3">
          {shown.length === 0 ? <li className="py-1.5 font-sans text-muted-foreground">No package matches.</li> : null}
          {shown.map((p) => (
            <li key={`${p.name}@${p.version}`} className="flex justify-between gap-3 border-b py-1.5">
              <DeviceText className="truncate">{p.name}</DeviceText>
              <DeviceText className="shrink-0 text-muted-foreground">{p.version}</DeviceText>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
