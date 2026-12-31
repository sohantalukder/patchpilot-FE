import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, choose, ok, refused, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { IssueDetail } from "./issue-detail";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));
const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

beforeEach(() => {
  resetApi();
  replace.mockReset();
});
afterEach(cleanup);

const issue = {
  number: 12,
  type: "TypeError",
  message: "<b>Cannot</b> read ‮txt.exe",
  state: "unresolved",
  platforms: ["android"],
  firstAppVersion: "2.3.0",
  lastAppVersion: "2.4.1",
  firstSeenTime: "2026-12-20T09:00:00Z",
  lastSeenTime: "2026-12-31T09:00:00Z",
  events: "40",
  installations: "9",
  totalEvents: "130",
  daily: Array.from({ length: 14 }, (_, i) => String(i)),
};
const event = (id: string, message: string, extra: object = {}) => ({
  id,
  platform: "android",
  installation: "0123456789abcdef",
  exceptions: [{ type: "TypeError", message, frames: [] }],
  steps: [],
  ...extra,
});

function as(role: string) {
  reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Shop", myRole: role }] }));
  reply("GetIssue", ok({ issue, versions: [{ appVersion: "2.4.1", events: "30" }, { appVersion: "2.3.0", events: "10" }] }));
}

describe("IssueDetail", () => {
  it("shows the issue as text, its counts and versions, and the recommended event", async () => {
    as("ROLE_VIEWER");
    reply("ListIssueEvents", ok({ events: [event("e1", "newest")] }));
    const { container } = renderWithClient(<IssueDetail orgId="o1" appId="a1" number={12} />);
    expect(await screen.findByText("newest")).toBeTruthy();
    expect(bodies.GetIssue?.[0]).toMatchObject({ organizationId: "o1", appId: "a1", number: 12, days: 14 });
    expect(bodies.ListIssueEvents?.[0]).toEqual({ organizationId: "o1", appId: "a1", number: 12, order: "recommended", pageSize: 1 });
    expect(screen.getByRole("tab", { name: "Recommended" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.queryByRole("button", { name: "Older" })).toBeNull();
    expect(screen.getByRole("link", { name: "Stack trace" }).getAttribute("href")).toBe("#stack");
    const message = screen.getByText("<b>Cannot</b> read ‮txt.exe");
    expect(message.tagName).toBe("BDI");
    expect(message.getAttribute("dir")).toBe("auto");
    expect(container.querySelector("h1 b, p b")).toBeNull();
    expect(screen.getByText("130")).toBeTruthy();
    expect(screen.getByRole("list", { name: "App versions" }).textContent).toContain("2.4.1 · 30 events");
    expect(screen.getByRole("button", { name: "Copy link" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Resolve" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Show user IDs, source and screen" })).toBeNull();
  });

  it("steps from the latest event to older ones with the page token and back to newer ones", async () => {
    as("ROLE_VIEWER");
    reply("ListIssueEvents", ok({ events: [event("e0", "recommended")] }), ok({ events: [event("e1", "newest")], nextPageToken: "t2" }), ok({ events: [event("e2", "older")], nextPageToken: "t3" }), ok({ events: [event("e1", "newest")], nextPageToken: "t2" }));
    renderWithClient(<IssueDetail orgId="o1" appId="a1" number={12} />);
    await screen.findByText("recommended");
    fireEvent.click(screen.getByRole("tab", { name: "Latest" }));
    await screen.findByText("newest");
    expect(bodies.ListIssueEvents?.[1]).toMatchObject({ order: "latest" });
    expect(screen.getByRole("button", { name: "Newer" })).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("button", { name: "Older" }));
    expect(await screen.findByText("older")).toBeTruthy();
    expect(bodies.ListIssueEvents?.[2]).toMatchObject({ order: "latest", pageSize: 1, pageToken: "t2" });
    fireEvent.click(screen.getByRole("button", { name: "Newer" }));
    expect(await screen.findByText("newest")).toBeTruthy();
  });

  it("lets a developer reveal user IDs and source, refetching with include_sensitive and saying it is audited", async () => {
    as("ROLE_DEVELOPER");
    reply("ListIssueEvents", ok({ events: [event("e1", "newest")] }), ok({ events: [event("e1", "newest", { userIdHash: "f".repeat(32) })] }));
    renderWithClient(<IssueDetail orgId="o1" appId="a1" number={12} />);
    fireEvent.click(await screen.findByRole("button", { name: "Show user IDs, source and screen" }));
    expect(await screen.findByText("f".repeat(32))).toBeTruthy();
    expect(bodies.ListIssueEvents?.at(-1)).toMatchObject({ includeSensitive: true });
    expect(screen.getByText(/recorded in the audit log/)).toBeTruthy();
  });

  it("says above the stack which source map is missing", async () => {
    as("ROLE_VIEWER");
    reply("ListIssueEvents", ok({ events: [event("e1", "newest", { symbolication: "missing", bundleSha256: "ab".repeat(32) })] }));
    renderWithClient(<IssueDetail orgId="o1" appId="a1" number={12} />);
    expect(await screen.findByText(/no source map was uploaded for bundle/)).toBeTruthy();
    expect(screen.getByText(/patchpilot symbols upload --platform android/)).toBeTruthy();
  });

  it("resolves the issue for roles that manage issues", async () => {
    as("ROLE_RELEASE_MANAGER");
    reply("ListIssueEvents", ok({ events: [event("e1", "newest")] }));
    reply("SetIssueState", ok({ changed: 1 }));
    renderWithClient(<IssueDetail orgId="o1" appId="a1" number={12} />);
    await screen.findByText("newest");
    expect(screen.queryByRole("button", { name: "Show user IDs, source and screen" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Reopen" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Resolve" }));
    await waitFor(() => expect(bodies.SetIssueState?.[0]).toEqual({ organizationId: "o1", appId: "a1", numbers: [12], state: "resolved" }));
  });

  it("changes priority for roles that manage issues, and shows it to the rest", async () => {
    as("ROLE_DEVELOPER");
    reply("ListIssueEvents", ok({ events: [event("e1", "newest")] }));
    reply("SetIssuePriority", ok({ priority: "low" }));
    renderWithClient(<IssueDetail orgId="o1" appId="a1" number={12} />);
    await screen.findByText("newest");
    await choose(screen.getByRole("combobox", { name: "Priority" }), "Low");
    await waitFor(() => expect(bodies.SetIssuePriority?.[0]).toEqual({ organizationId: "o1", appId: "a1", number: 12, priority: "low" }));
    cleanup();
    as("ROLE_VIEWER");
    renderWithClient(<IssueDetail orgId="o1" appId="a1" number={12} />);
    await screen.findByText("newest");
    expect(screen.queryByRole("combobox", { name: "Priority" })).toBeNull();
  });

  it("says when the issue doesn't exist and when no event is kept", async () => {
    reply("ListOrganizations", ok({ organizations: [] }));
    reply("GetIssue", refused("not_found", "no such issue"));
    reply("ListIssueEvents", ok({ events: [] }));
    renderWithClient(<IssueDetail orgId="o1" appId="a1" number={99} />);
    expect(screen.getByRole("status")).toBeTruthy();
    expect(await screen.findByText("Issue not found.")).toBeTruthy();
    cleanup();
    as("ROLE_VIEWER");
    renderWithClient(<IssueDetail orgId="o1" appId="a1" number={12} />);
    expect(await screen.findByText("No events kept.")).toBeTruthy();
  });

  it("opens the issue a merged number now belongs to", async () => {
    reply("GetIssue", ok({ issue: { ...issue, number: 30 }, versions: [] }));
    reply("ListIssueEvents", ok({ events: [] }));
    renderWithClient(<IssueDetail orgId="o1" appId="a1" number={12} />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/orgs/o1/apps/a1/stability/issues/30"));
  });
});
