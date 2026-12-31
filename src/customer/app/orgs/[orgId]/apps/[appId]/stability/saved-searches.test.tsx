import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { SavedSearches, type SavableFilters } from "./saved-searches";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const filters: SavableFilters = { search: "pay", sort: "events", state: "unresolved", priority: "high", substatus: "", assignee: "me", platform: "", appVersion: "", verifiedOnly: false, bookmarkedOnly: false, days: 30 };

describe("SavedSearches", () => {
  it("applies a saved search, deletes one, and saves the current filters under a name", async () => {
    reply("ListSavedSearches", ok({ searches: [{ id: "s1", name: "<b>Mine</b>", days: 7, filter: { state: "resolved", sort: "priority", assignee: "me" } }] }));
    reply("SaveSearch", ok({ search: { id: "s2", name: "Pay" } }));
    reply("DeleteSavedSearch", ok({ deleted: true }));
    const onApply = vi.fn();
    renderWithClient(<SavedSearches orgId="o1" appId="a1" current={filters} onApply={onApply} />);
    fireEvent.click(screen.getByRole("button", { name: "Saved" }));
    fireEvent.click(await screen.findByRole("button", { name: "<b>Mine</b>" }));
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({ state: "resolved", sort: "priority", assignee: "me", days: 7 }));
    fireEvent.click(screen.getByRole("button", { name: "Saved" }));
    fireEvent.click(await screen.findByRole("button", { name: "Delete saved search <b>Mine</b>" }));
    await waitFor(() => expect(bodies.DeleteSavedSearch?.[0]).toEqual({ organizationId: "o1", appId: "a1", id: "s1" }));
    fireEvent.change(screen.getByLabelText("Save current filters as"), { target: { value: " Pay " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(bodies.SaveSearch?.[0]).toEqual({
        organizationId: "o1",
        appId: "a1",
        name: "Pay",
        days: 30,
        filter: { search: "pay", sort: "events", state: "unresolved", priority: "high", assignee: "me" },
      }),
    );
  });
});
