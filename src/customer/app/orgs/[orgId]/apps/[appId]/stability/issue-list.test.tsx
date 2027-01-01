import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, choose, ok, refused, renderWithClient, reply, resetApi, unavailable } from "../../../../../test-utils";
import { IssueList, stateFromUrl, urlWithState } from "./issue-list";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  window.history.replaceState(null, "", "/orgs/o1/apps/a1/stability");
});
afterEach(cleanup);

const issue = (number: number, extra: object = {}) => ({
  number,
  type: "TypeError",
  message: "Cannot read properties of undefined",
  culprit: "addToCart (src/cart.ts)",
  platforms: ["android", "ios"],
  state: "unresolved",
  handled: true,
  priority: "medium",
  firstAppVersion: "2.3.0",
  lastAppVersion: "2.4.1",
  lastSeenTime: "2026-12-31T09:00:00Z",
  firstSeenTime: "2026-12-20T09:00:00Z",
  events: "12",
  installations: "4",
  daily: ["0", "3", "9"],
  hourly: Array.from({ length: 24 }, (_, i) => (i === 23 ? "5" : "0")),
  ...extra,
});

describe("IssueList", () => {
  it("opens on the Prioritized view and shows each row in Sentry's columns", async () => {
    reply("ListIssues", ok({ issues: [issue(7, { handled: false, substatus: "regressed", priority: "high", forReview: true, unsymbolicated: true, assigneeId: "u1", assigneeName: "Rafi Ahmed" }), issue(8, { overflow: true, substatus: "escalating", priority: "low" })] }));
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage={false} />);
    expect(await screen.findAllByRole("link", { name: "TypeError" })).toHaveLength(2);
    expect(bodies.ListIssues?.[0]).toEqual({ organizationId: "o1", appId: "a1", days: 14, filter: { query: "is:unresolved !priority:low", sort: "priority" }, pageSize: 50 });
    expect(screen.getByRole("button", { name: "Prioritized" }).getAttribute("aria-current")).toBe("true");
    expect(screen.getAllByRole("link", { name: "TypeError" })[0]!.getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/issues/7");
    expect(screen.getByText("#7")).toBeTruthy();
    expect(screen.getByText("Fatal")).toBeTruthy();
    expect(screen.getByText("Unhandled")).toBeTruthy();
    expect(screen.getAllByText("Regressed").map((e) => e.tagName)).toEqual(["BUTTON", "SPAN"]);
    expect(screen.getAllByText("For review").map((e) => e.tagName)).toEqual(["BUTTON", "SPAN"]);
    expect(screen.getByText("High")).toBeTruthy();
    expect(screen.getByText("Low")).toBeTruthy();
    expect(screen.getByText("Unsymbolicated")).toBeTruthy();
    expect(screen.getByText("Over the new-issue cap")).toBeTruthy();
    expect(screen.getByText("Rafi Ahmed")).toBeTruthy();
    expect(screen.getByText("RA")).toBeTruthy();
    expect(screen.getByText("Nobody")).toBeTruthy();
    expect(screen.getAllByRole("img", { name: "5 events over 24 hours" })).toHaveLength(2);
    await choose(screen.getByRole("combobox", { name: "Graph" }), "14 days");
    expect(screen.getAllByRole("img", { name: "12 events over 3 days" })).toHaveLength(2);
    expect(screen.queryByRole("checkbox", { name: /Select issue/ })).toBeNull();
  });

  it("switches views, the channel and the period, and keeps them in the URL", async () => {
    reply("ListIssues", ok({ issues: [] }));
    reply("SuggestIssueSearch", ok({ values: [{ value: "production", events: "9" }] }));
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage />);
    expect(await screen.findByText("No issues match this search.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "For review" }));
    await choose(screen.getByRole("combobox", { name: "Channel" }), "production");
    await choose(screen.getByRole("combobox", { name: "Period" }), "Last 30 days");
    fireEvent.click(screen.getByRole("checkbox", { name: "Verified only" }));
    await waitFor(() =>
      expect(bodies.ListIssues?.at(-1)).toMatchObject({ days: 30, filter: { query: "is:unresolved is:for_review channel:production", sort: "last_seen", verifiedOnly: true } }),
    );
    expect(new URLSearchParams(window.location.search).get("q")).toBe("is:unresolved is:for_review");
    expect(window.location.search).toContain("channel=production");
    fireEvent.click(screen.getByRole("button", { name: "Show every issue" }));
    await waitFor(() => expect(bodies.ListIssues?.at(-1)).toMatchObject({ filter: { sort: "last_seen" } }));
    expect((bodies.ListIssues?.at(-1) as { filter: object }).filter).not.toHaveProperty("query");
  });

  it("shows the API's reason under the search box when it can't read the query", async () => {
    window.history.replaceState(null, "", "/orgs/o1/apps/a1/stability?q=is:open");
    reply("ListIssues", refused("invalid_argument", "invalid argument: in is:open, use unresolved, resolved or ignored"));
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage={false} />);
    expect((await screen.findByRole("alert")).textContent).toBe("In is:open, use unresolved, resolved or ignored");
    expect(screen.getByRole("combobox", { name: "Search issues" }).getAttribute("aria-invalid")).toBe("true");
    expect(bodies.ListIssues).toHaveLength(1);
  });

  it("marks the selected issues reviewed, then resolves others, in one request each", async () => {
    reply("ListIssues", ok({ issues: [issue(7), issue(8), issue(9)] }));
    reply("MarkIssuesReviewed", ok({ marked: 2 }));
    reply("SetIssueState", ok({ changed: 1 }));
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Select issue #7" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select issue #9" }));
    expect(screen.getByText("2 issues selected")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mark reviewed" }));
    expect(await screen.findByText("2 issues marked reviewed.")).toBeTruthy();
    expect(bodies.MarkIssuesReviewed?.[0]).toEqual({ organizationId: "o1", appId: "a1", numbers: [7, 9] });
    fireEvent.click(screen.getByRole("checkbox", { name: "Select issue #8" }));
    fireEvent.click(screen.getByRole("button", { name: "Resolve" }));
    expect(await screen.findByText("1 issue changed.")).toBeTruthy();
    expect(bodies.SetIssueState?.[0]).toEqual({ organizationId: "o1", appId: "a1", numbers: [8], state: "resolved" });
  });

  it("selects a whole page, then ignores it", async () => {
    reply("ListIssues", ok({ issues: [issue(7), issue(8)] }));
    reply("SetIssueState", ok({ changed: 2 }));
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Select every issue on this page" }));
    fireEvent.click(screen.getByRole("button", { name: "Ignore" }));
    await waitFor(() => expect(bodies.SetIssueState?.[0]).toMatchObject({ numbers: [7, 8], state: "ignored" }));
  });

  it("pages with the API's token", async () => {
    reply("ListIssues", ok({ issues: [issue(7)], nextPageToken: "p2" }), ok({ issues: [issue(3)] }));
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage={false} />);
    fireEvent.click(await screen.findByRole("button", { name: "Next page" }));
    expect(await screen.findByText("#3")).toBeTruthy();
    expect(bodies.ListIssues?.[1]).toMatchObject({ pageToken: "p2" });
  });

  it("shows loading, then the billing lockout or a retry", async () => {
    reply("ListIssues", refused("permission_denied", "your role does not allow this"));
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage={false} />);
    expect(screen.getAllByRole("status").length).toBeGreaterThan(0);
    expect(await screen.findByText("Your role can't see monitoring.")).toBeTruthy();
    cleanup();
    reply("ListIssues", unavailable);
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage={false} />);
    expect(await screen.findByText("We couldn't load the issues.")).toBeTruthy();
  });

  it("assigns the selected issues in one request", async () => {
    reply("ListIssues", ok({ issues: [issue(7), issue(8)] }));
    reply("ListMembers", ok({ members: [{ id: "m1", identityId: "0194a000-0000-7000-8000-000000000009", email: "rafi@example.com", displayName: "Rafi" }] }));
    reply("SetIssueAssignee", ok({ changed: 2 }));
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Select every issue on this page" }));
    await waitFor(() => expect((screen.getByRole("combobox", { name: "Assignee" }) as HTMLButtonElement).disabled).toBe(false));
    await choose(screen.getByRole("combobox", { name: "Assignee" }), "Rafi");
    await waitFor(() =>
      expect(bodies.SetIssueAssignee?.[0]).toEqual({ organizationId: "o1", appId: "a1", numbers: [7, 8], assigneeId: "0194a000-0000-7000-8000-000000000009" }),
    );
  });

  it("merges the selected issues into the one with the most events, after a confirmation", async () => {
    reply("ListIssues", ok({ issues: [issue(7, { totalEvents: 5 }), issue(8, { totalEvents: 40 })] }));
    reply("MergeIssues", ok({ merged: 1 }));
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Select every issue on this page" }));
    fireEvent.click(screen.getByRole("button", { name: "Merge" }));
    fireEvent.click(screen.getByRole("button", { name: "Merge into #8" }));
    await waitFor(() => expect(bodies.MergeIssues?.[0]).toEqual({ organizationId: "o1", appId: "a1", target: 8, numbers: [7] }));
  });
});

describe("the list's URL", () => {
  it("round-trips the state, leaving defaults and other parameters alone", () => {
    const s = { query: 'device:"Pixel 8"', sort: "events", days: 30, channel: "beta", graph: "period" as const, verifiedOnly: true };
    const url = urlWithState("?tab=x", s);
    expect(stateFromUrl(url)).toEqual(s);
    expect(new URLSearchParams(url).get("tab")).toBe("x");
    expect(urlWithState("", stateFromUrl(""))).toBe("");
    expect(stateFromUrl("?days=5").days).toBe(14);
  });
});
