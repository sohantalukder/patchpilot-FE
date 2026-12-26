import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { calls, ok, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { StoreSummary } from "./store-summary";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("StoreSummary", () => {
  it("shows each store's production release and links to the Store page", async () => {
    reply(
      "ListStoreReleases",
      ok({
        releases: [
          { id: "r2", platform: "PLATFORM_ANDROID", version: "1.3.0", build: "46", track: "internal", status: "completed", source: "cli" },
          { id: "r1", platform: "PLATFORM_ANDROID", version: "1.2.0", build: "45", track: "production", status: "in_progress", rolloutFraction: 0.2, source: "cli" },
          { id: "r3", platform: "PLATFORM_IOS", version: "1.2.0", build: "45", track: "app_store", status: "approved", phasedState: "active", phasedDay: 2, source: "sync" },
        ],
      }),
    );
    renderWithClient(<StoreSummary orgId="o1" appId="a1" />);
    expect(await screen.findByRole("heading", { name: "In the stores" })).toBeTruthy();
    expect(screen.getByText("Production · 20%")).toBeTruthy();
    expect(screen.getByText("App Store · Day 2 of 7")).toBeTruthy();
    expect(screen.queryByText("1.3.0")).toBeNull();
    expect(screen.getByRole("link", { name: "Store" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/store");
  });

  it("stays hidden while nothing is recorded", async () => {
    reply("ListStoreReleases", ok({ releases: [] }));
    const { container } = renderWithClient(<StoreSummary orgId="o1" appId="a1" />);
    await waitFor(() => expect(calls).toContain("ListStoreReleases"));
    expect(container.textContent).toBe("");
  });
});
