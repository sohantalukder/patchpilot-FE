import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { IssueEvents } from "./issue-events";
import { SimilarIssues } from "./issue-similar";
import { IssueTags } from "./issue-tags";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("IssueTags", () => {
  it("groups the top values by dimension with each value's share", async () => {
    reply(
      "ListIssueTags",
      ok({
        values: [
          { key: "app_version", value: "4.2.0", events: 3, total: 4 },
          { key: "app_version", value: "4.10.0", events: 1, total: 4 },
          { key: "tag:<b>screen</b>", value: "<script>x</script>", events: 1, total: 1 },
        ],
      }),
    );
    const { container } = renderWithClient(<IssueTags orgId="o1" appId="a1" number={12} days={14} />);
    expect(await screen.findByRole("heading", { name: "App version" })).toBeTruthy();
    expect(screen.getByText("75%")).toBeTruthy();
    expect(screen.getByText("25%")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "<b>screen</b>" })).toBeTruthy();
    expect(screen.getByText("<script>x</script>")).toBeTruthy();
    expect(container.querySelector("script")).toBeNull();
    expect(bodies.ListIssueTags?.[0]).toEqual({ organizationId: "o1", appId: "a1", number: 12, days: 14 });
  });

  it("says when no event is kept", async () => {
    reply("ListIssueTags", ok({ values: [] }));
    renderWithClient(<IssueTags orgId="o1" appId="a1" number={12} days={14} />);
    expect(await screen.findByText("No kept events in this period.")).toBeTruthy();
  });
});

describe("IssueEvents", () => {
  it("lists kept events with their code, device and installation", async () => {
    reply(
      "ListIssueEvents",
      ok({
        events: [{ id: "e1", platform: "android", appVersion: "4.2.0", appBuild: "412", device: { model: "Pixel 8", osVersion: "15" }, installation: "a1b2c3d4e5f60718", verified: false }],
        nextPageToken: "n",
      }),
    );
    renderWithClient(<IssueEvents orgId="o1" appId="a1" number={12} />);
    expect(bodies.ListIssueEvents).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: "Show all events" }));
    expect(await screen.findByText("Pixel 8")).toBeTruthy();
    expect(screen.getByText("(412)")).toBeTruthy();
    expect(screen.getByRole("link", { name: "a1b2c3d4e5f60718" }).getAttribute("href")).toContain("a1b2c3d4e5f60718");
    expect(screen.getByText("Not verified")).toBeTruthy();
    expect(bodies.ListIssueEvents?.[0]).toMatchObject({ number: 12, pageSize: 25 });
  });
});

describe("SimilarIssues", () => {
  it("lists look-alikes with the reason and merges one here after a confirmation", async () => {
    reply("ListSimilarIssues", ok({ issues: [{ number: 31, type: "<i>CartError</i>", state: "unresolved", events: 4, sameCulprit: true, sameMessage: false, culprit: "pay (cart.dart)" }] }));
    reply("MergeIssues", ok({ merged: 1 }));
    renderWithClient(<SimilarIssues orgId="o1" appId="a1" number={12} canManage />);
    expect(await screen.findByText("Same culprit")).toBeTruthy();
    expect(screen.getByText("<i>CartError</i>")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Merge into this issue" }));
    fireEvent.click(screen.getByRole("button", { name: "Merge #31 here" }));
    await waitFor(() => expect(bodies.MergeIssues?.[0]).toEqual({ organizationId: "o1", appId: "a1", target: 12, numbers: [31] }));
  });

  it("shows nothing when nothing looks alike", async () => {
    reply("ListSimilarIssues", ok({ issues: [] }));
    const { container } = renderWithClient(<SimilarIssues orgId="o1" appId="a1" number={12} canManage={false} />);
    await waitFor(() => expect(bodies.ListSimilarIssues).toBeDefined());
    await waitFor(() => expect(container.textContent).toBe(""));
  });
});
