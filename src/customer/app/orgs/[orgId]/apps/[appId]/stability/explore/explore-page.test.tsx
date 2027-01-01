import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, choose, ok, refused, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { ExplorePage, exploreFromUrl, exploreToUrl } from "./explore-page";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  window.history.replaceState(null, "", "/orgs/o1/apps/a1/stability/explore");
});
afterEach(cleanup);

const result = ok({ interval: "day", groups: [{ group: "CartError", value: 3, rows: "3" }], points: [] });

describe("ExplorePage", () => {
  it("runs the default query, then changes measure, group, period and dataset, keeping them in the URL", async () => {
    reply("RunExplore", result);
    reply("ListExploreQueries", ok({ queries: [] }));
    renderWithClient(<ExplorePage orgId="o1" appId="a1" />);
    expect(await screen.findByRole("columnheader", { name: "Group" })).toBeTruthy();
    expect(bodies.RunExplore?.[0]).toEqual({ organizationId: "o1", appId: "a1", spec: { dataset: "errors", measure: "count", days: 7 } });
    await choose(screen.getByRole("combobox", { name: "Visualize" }), "Installations");
    await choose(screen.getByRole("combobox", { name: "Group by" }), "Error type");
    await choose(screen.getByRole("combobox", { name: "Period" }), "Last 30 days");
    await waitFor(() => expect(bodies.RunExplore?.at(-1)).toMatchObject({ spec: { measure: "installations", groupBy: "type", days: 30 } }));
    expect(window.location.search).toBe("?m=installations&g=type&days=30");
    fireEvent.change(screen.getByLabelText("Group by a tag key"), { target: { value: "flavor" } });
    fireEvent.submit(screen.getByLabelText("Group by a tag key"));
    await waitFor(() => expect(bodies.RunExplore?.at(-1)).toMatchObject({ spec: { groupBy: "tag:flavor" } }));
    fireEvent.click(screen.getByRole("button", { name: "Sessions" }));
    await waitFor(() => expect(bodies.RunExplore?.at(-1)).toEqual({ organizationId: "o1", appId: "a1", spec: { dataset: "sessions", measure: "count", days: 7 } }));
    expect(screen.getByRole("button", { name: "Sessions" }).getAttribute("aria-current")).toBe("true");
    expect(screen.queryByLabelText("Group by a tag key")).toBeNull();
  });

  it("shows the API's reason under the filter when it refuses the query", async () => {
    window.history.replaceState(null, "", "/orgs/o1/apps/a1/stability/explore?d=spans&q=op:db");
    reply("RunExplore", refused("invalid_argument", "invalid argument: in op:db, use ui.load"));
    reply("ListExploreQueries", ok({ queries: [] }));
    renderWithClient(<ExplorePage orgId="o1" appId="a1" />);
    expect((await screen.findByRole("alert")).textContent).toBe("In op:db, use ui.load");
  });

  it("opens, saves and deletes saved queries", async () => {
    reply("RunExplore", result);
    reply("ListExploreQueries", ok({ queries: [{ id: "q1", name: "Slow calls", spec: { dataset: "spans", measure: "p95", groupBy: "description", days: 14 } }] }));
    reply("SaveExploreQuery", ok({ query: { id: "q2", name: "Mine" } }));
    reply("DeleteExploreQuery", ok({ deleted: true }));
    renderWithClient(<ExplorePage orgId="o1" appId="a1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Saved queries (1)" }));
    fireEvent.click(await screen.findByRole("button", { name: "Slow calls" }));
    await waitFor(() => expect(bodies.RunExplore?.at(-1)).toMatchObject({ spec: { dataset: "spans", measure: "p95", groupBy: "description", days: 14 } }));
    fireEvent.click(screen.getByRole("button", { name: "Save query" }));
    fireEvent.change(await screen.findByLabelText("Name"), { target: { value: " Mine " } });
    fireEvent.click(screen.getAllByRole("button", { name: "Save query" }).at(-1)!);
    await waitFor(() => expect(bodies.SaveExploreQuery?.[0]).toMatchObject({ name: "Mine", spec: { dataset: "spans", measure: "p95" } }));
    fireEvent.click(screen.getByRole("button", { name: "Saved queries (1)" }));
    fireEvent.click(await screen.findByRole("button", { name: "Delete saved query Slow calls" }));
    await waitFor(() => expect(bodies.DeleteExploreQuery?.[0]).toEqual({ organizationId: "o1", appId: "a1", id: "q1" }));
  });

  it("round-trips its URL and drops what a dataset can't do", () => {
    const s = { dataset: "spans", measure: "p95", groupBy: "http.host", query: "op:http.client", days: 30 };
    expect(exploreFromUrl(exploreToUrl("?x=1", s))).toEqual(s);
    expect(exploreFromUrl("?d=sessions&m=p95&days=30")).toEqual({ dataset: "sessions", measure: "count", groupBy: "", query: "", days: 7 });
    expect(exploreToUrl("", exploreFromUrl(""))).toBe("");
  });
});
