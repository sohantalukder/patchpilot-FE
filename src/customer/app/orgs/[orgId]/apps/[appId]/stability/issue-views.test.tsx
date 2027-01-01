import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { IssueViews } from "./issue-views";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("IssueViews", () => {
  it("marks the matching tab, opens saved views (old ones as a query) and deletes one", async () => {
    reply("ListSavedSearches", ok({ searches: [{ id: "s1", name: "<b>Mine</b>", days: 7, filter: { state: "resolved", sort: "priority", assignee: "me" } }] }));
    reply("DeleteSavedSearch", ok({ deleted: true }));
    const onSelect = vi.fn();
    renderWithClient(<IssueViews orgId="o1" appId="a1" query="is:unresolved is:regressed" sort="last_seen" days={14} onSelect={onSelect} />);
    expect(screen.getByRole("button", { name: "Regressed" }).getAttribute("aria-current")).toBe("true");
    expect(screen.getByRole("button", { name: "Prioritized" }).getAttribute("aria-current")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Escalating" }));
    expect(onSelect).toHaveBeenLastCalledWith({ query: "is:unresolved is:escalating", sort: "last_seen" });
    fireEvent.click(await screen.findByRole("button", { name: "<b>Mine</b>" }));
    expect(onSelect).toHaveBeenLastCalledWith({ query: "is:resolved assigned:me", sort: "priority", days: 7 });
    fireEvent.click(screen.getByRole("button", { name: "Delete view <b>Mine</b>" }));
    await waitFor(() => expect(bodies.DeleteSavedSearch?.[0]).toEqual({ organizationId: "o1", appId: "a1", id: "s1" }));
  });

  it("saves the current query, sort and period under a name", async () => {
    reply("ListSavedSearches", ok({ searches: [] }));
    reply("SaveSearch", ok({ search: { id: "s2", name: "Fatal" } }));
    renderWithClient(<IssueViews orgId="o1" appId="a1" query="level:fatal " sort="events" days={30} onSelect={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Save view" }));
    fireEvent.change(await screen.findByLabelText("Save this search, sort and period as"), { target: { value: " Fatal " } });
    fireEvent.click(screen.getAllByRole("button", { name: "Save view" }).at(-1)!);
    await waitFor(() => expect(bodies.SaveSearch?.[0]).toEqual({ organizationId: "o1", appId: "a1", name: "Fatal", days: 30, filter: { query: "level:fatal ", sort: "events" } }));
  });
});
