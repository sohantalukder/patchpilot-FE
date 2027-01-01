"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { Loading } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";

import { api } from "../../../../../../../api";
import { orgKeys } from "../../../../../queries";
import { shortSha } from "../../code-link-rules";
import { MonitoringLoadState } from "../../monitoring-load-state";

/**
 * The commits the newest uploaded build of a version was made from (ADR-0052 §2), as its CI read them from git. Subjects
 * and author names are member input, shown as plain text.
 */
export function ReleaseCommits({ orgId, appId, version }: { orgId: string; appId: string; version: string }) {
  const commits = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "release-commits", version],
    queryFn: () => api.monitoring.getReleaseCommits({ organizationId: orgId, appId, appVersion: version }),
    retry: (n, e) => rpcCode(e) !== "not_found" && n < 2,
  });
  let body;
  if (commits.isPending) body = <Loading label="Loading commits…" shape="text" />;
  else if (commits.isError && rpcCode(commits.error) === "not_found")
    body = (
      <p className="text-sm text-muted-foreground">
        No commits were uploaded for this version. Upload them from CI with <code className="break-all">patchpilot monitor commits</code>.
      </p>
    );
  else if (commits.isError)
    body = <MonitoringLoadState error={commits.error} what="this version's commits" missing="App not found." onRetry={() => void commits.refetch()} retrying={commits.isFetching} />;
  else {
    const d = commits.data;
    body = (
      <>
        <p className="text-xs text-muted-foreground">
          Build {d.appBuild} ({d.platform === "ios" ? "iOS" : "Android"}), {d.commits.length === 1 ? "1 commit" : `${d.commits.length} commits`}
        </p>
        <ul className="divide-y">
          {d.commits.map((c) => (
            <li key={c.sha} className="grid gap-x-3 gap-y-0.5 py-2 text-sm sm:grid-cols-[auto_1fr_auto_auto]">
              <span className="font-mono text-[13px]">{shortSha(c.sha)}</span>
              <span className="min-w-0 break-words">{c.subject}</span>
              <span className="text-muted-foreground">{c.author}</span>
              <span className="text-muted-foreground tabular-nums">{c.files.length === 1 ? "1 file" : `${c.files.length} files`}</span>
            </li>
          ))}
        </ul>
      </>
    );
  }
  return (
    <section aria-label="Commits" className="min-w-0 space-y-3 rounded-md border bg-card p-4">
      <h2 className="text-sm font-semibold">Commits</h2>
      {body}
    </section>
  );
}
