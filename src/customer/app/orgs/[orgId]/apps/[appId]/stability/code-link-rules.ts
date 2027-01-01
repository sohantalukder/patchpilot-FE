import type { CodeMapping, Tracker } from "@patchpilot/api/customer";

/** The host kind a repository URL is on; anything but GitLab and Bitbucket links like GitHub. */
function host(url: string): "gitlab" | "bitbucket" | "github" {
  const h = new URL(url).hostname;
  if (h === "gitlab.com" || h.startsWith("gitlab.")) return "gitlab";
  if (h === "bitbucket.org") return "bitbucket";
  return "github";
}

/** Where a frame's file and line are in the repository by the first mapping whose prefix the file starts with. */
export function sourceUrl(mappings: CodeMapping[], file: string, line: number): string | undefined {
  const m = mappings.find((x) => file.startsWith(x.prefix));
  if (!m) return undefined;
  const path = (m.path + file.slice(m.prefix.length)).split("/").map(encodeURIComponent).join("/");
  const branch = encodeURIComponent(m.branch);
  switch (host(m.repository)) {
    case "gitlab":
      return `${m.repository}/-/blob/${branch}/${path}${line > 0 ? `#L${line}` : ""}`;
    case "bitbucket":
      return `${m.repository}/src/${branch}/${path}${line > 0 ? `#lines-${line}` : ""}`;
    default:
      return `${m.repository}/blob/${branch}/${path}${line > 0 ? `#L${line}` : ""}`;
  }
}

/** A tracker's name on its button. */
export function trackerLabel(t: Tracker): string {
  return t.kind === "jira" ? "Jira" : t.kind === "gitlab" ? "GitLab" : "GitHub";
}

/** The tracker's own new-issue page, prefilled with a title and a body (ADR-0052 §5). */
export function trackerUrl(t: Tracker, title: string, body: string): string {
  const q = (o: Record<string, string>) => new URLSearchParams(o).toString();
  switch (t.kind) {
    case "gitlab":
      return `${t.url}/-/issues/new?${q({ "issue[title]": title, "issue[description]": body })}`;
    case "jira":
      return `${t.url}/secure/CreateIssueDetails!init.jspa?${q({ pid: t.projectId, issuetype: t.issueTypeId, summary: title, description: body })}`;
    default:
      return `${t.url}/issues/new?${q({ title, body })}`;
  }
}

/** The first 7 characters of a SHA, as git shows it. */
export function shortSha(sha: string): string {
  return sha.slice(0, 7);
}
