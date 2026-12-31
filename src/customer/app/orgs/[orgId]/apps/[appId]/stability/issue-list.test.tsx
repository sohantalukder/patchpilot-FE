import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi, unavailable } from "../../../../../test-utils";
import { IssueList } from "./issue-list";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const issue = (number: number, extra: object = {}) => ({
  number,
  type: "TypeError",
  message: "Cannot read properties of undefined",
  culprit: "addToCart (src/cart.ts)",
  platforms: ["android", "ios"],
  state: "unresolved",
  firstAppVersion: "2.3.0",
  lastAppVersion: "2.4.1",
  lastSeenTime: "2026-12-31T09:00:00Z",
  events: "12",
  installations: "4",
  daily: ["0", "3", "9"],
  ...extra,
});

describe("IssueList", () => {
  it("asks for the unresolved issues of the last 14 days and shows each row", async () => {
    reply("ListIssues", ok({ issues: [issue(7, { regressedTime: "2026-12-30T00:00:00Z", unsymbolicated: true }), issue(8, { overflow: true })] }));
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage={false} />);
    expect(await screen.findByRole("link", { name: "#7 TypeError" })).toBeTruthy();
    expect(bodies.ListIssues?.[0]).toMatchObject({ organizationId: "o1", appId: "a1", days: 14, filter: { state: "unresolved" }, pageSize: 50 });
    expect(screen.getByRole("link", { name: "#7 TypeError" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/issues/7");
    expect(screen.getAllByText("addToCart (src/cart.ts)")).toHaveLength(2);
    expect(screen.getByText("Regressed")).toBeTruthy();
    expect(screen.getByText("Unsymbolicated")).toBeTruthy();
    expect(screen.getByText("Over the new-issue cap")).toBeTruthy();
    expect(screen.getAllByText("2.3.0 → 2.4.1")).toHaveLength(2);
    expect(screen.getAllByRole("img", { name: "12 events over 3 days" })).toHaveLength(2);
    expect(screen.queryByRole("checkbox", { name: /Select issue/ })).toBeNull();
  });

  it("sends the filters and says when they match nothing", async () => {
    reply("ListIssues", ok({ issues: [] }));
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage />);
    expect(await screen.findByText("No issues yet.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Platform"), { target: { value: "ios" } });
    fireEvent.change(screen.getByLabelText("Period"), { target: { value: "30" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Verified only" }));
    expect(await screen.findByText("No issues match these filters.")).toBeTruthy();
    await waitFor(() => expect(bodies.ListIssues?.at(-1)).toMatchObject({ days: 30, filter: { state: "unresolved", platform: "ios", verifiedOnly: true } }));
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(await screen.findByText("No issues yet.")).toBeTruthy();
  });

  it("resolves the selected issues in one request", async () => {
    reply("ListIssues", ok({ issues: [issue(7), issue(8), issue(9)] }));
    reply("SetIssueState", ok({ changed: 2 }));
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Select issue #7" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select issue #9" }));
    expect(screen.getByText("2 issues selected")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Resolve" }));
    expect(await screen.findByText("2 issues changed.")).toBeTruthy();
    expect(bodies.SetIssueState?.[0]).toEqual({ organizationId: "o1", appId: "a1", numbers: [7, 9], state: "resolved" });
    await waitFor(() => expect(bodies.ListIssues?.length).toBeGreaterThan(1));
  });

  it("selects a whole page, then reopens or ignores it", async () => {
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
    expect(await screen.findByRole("link", { name: "#3 TypeError" })).toBeTruthy();
    expect(bodies.ListIssues?.[1]).toMatchObject({ pageToken: "p2" });
  });

  it("shows loading, then the billing lockout or a retry", async () => {
    reply("ListIssues", refused("permission_denied", "your role does not allow this"));
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage={false} />);
    expect(screen.getByRole("status")).toBeTruthy();
    expect(await screen.findByText("Your role can't see monitoring.")).toBeTruthy();
    cleanup();
    reply("ListIssues", unavailable);
    renderWithClient(<IssueList orgId="o1" appId="a1" canManage={false} />);
    expect(await screen.findByText("We couldn't load the issues.")).toBeTruthy();
  });
});
