import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, choose, ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { ReleasesPage } from "./releases-page";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  window.history.replaceState(null, "", "/orgs/o1/apps/a1/stability/releases");
});
afterEach(cleanup);

const releases = [
  { version: "4.3.0", platforms: ["android", "ios"], sessions: "1000", crashed: "6", installations: "500", crashedInstallations: "2", adoption: 0.64, stage: "adopted", newIssues: "3", firstTime: "2026-12-28T09:00:00Z" },
  { version: "4.2.1", platforms: ["android"], sessions: "2000", crashed: "40", installations: "800", crashedInstallations: "9", adoption: 0.28, stage: "adopted", newIssues: "1" },
  { version: "4.2.0", platforms: ["ios"], sessions: "300", crashed: "3", installations: "100", crashedInstallations: "1", adoption: 0.04, stage: "replaced", newIssues: "0" },
];

describe("ReleasesPage", () => {
  it("lists releases with their stage, adoption and rates, marking those under the median in words", async () => {
    reply("ListReleaseHealth", ok({ releases }));
    renderWithClient(<ReleasesPage orgId="o1" appId="a1" />);
    expect((await screen.findByRole("link", { name: "4.3.0" })).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/releases/4.3.0");
    expect(screen.getAllByText("Adopted")).toHaveLength(2);
    expect(screen.getByText("Replaced")).toBeTruthy();
    expect(screen.getByText("99.40%")).toBeTruthy();
    expect(screen.getByText("64%")).toBeTruthy();
    expect(screen.getAllByText("below median")).toHaveLength(1);
    expect(screen.getByText("98.00%").textContent).toContain("below median");
    expect(bodies.ListReleaseHealth?.[0]).toEqual({ organizationId: "o1", appId: "a1", filter: { days: 14 } });
  });

  it("filters by platform into the request and the URL", async () => {
    reply("ListReleaseHealth", ok({ releases }), ok({ releases: [] }));
    renderWithClient(<ReleasesPage orgId="o1" appId="a1" />);
    await screen.findByRole("link", { name: "4.3.0" });
    await choose(screen.getByRole("combobox", { name: "Platform" }), "iOS");
    expect(await screen.findByText("No sessions in this period.")).toBeTruthy();
    await waitFor(() => expect(window.location.search).toBe("?platform=ios"));
    expect(bodies.ListReleaseHealth?.at(-1)).toEqual({ organizationId: "o1", appId: "a1", filter: { days: 14, platform: "ios" } });
  });
});
