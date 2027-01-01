import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, refused, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { ReleasePage } from "./release-page";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  window.history.replaceState(null, "", "/orgs/o1/apps/a1/stability/releases/4.3.0");
});
afterEach(cleanup);

const r430 = { version: "4.3.0", platforms: ["android"], sessions: "1000", errored: "20", abnormal: "3", crashed: "6", installations: "500", crashedInstallations: "2", adoption: 0.64, recentSessions: "640", stage: "adopted", newIssues: "1" };
const r421 = { version: "4.2.1", platforms: ["android"], sessions: "2000", errored: "10", abnormal: "0", crashed: "40", installations: "800", crashedInstallations: "9", adoption: 0.28, recentSessions: "280", stage: "adopted", newIssues: "0" };

describe("ReleasePage", () => {
  it("shows the release against an adopted one, how sessions ended, the OTA split and its new issues", async () => {
    reply("ListReleaseHealth", ok({ releases: [r430, r421] }));
    reply("GetReleaseHealth",
      ok({ release: r430, days: [{ day: "2027-01-01", sessions: "1000", crashed: "6" }], durationP50Ms: 220000, durationP90Ms: 725000,
        updates: [{ updateNumber: 0, sessions: "300", crashed: "2" }, { updateId: "u1", updateNumber: 12, sessions: "700", crashed: "4" }],
        issues: [{ number: 142, type: "StateError", culprit: "CheckoutPage.submit", events: "310" }] }),
      ok({ release: r421, days: [] }));
    renderWithClient(<ReleasePage orgId="o1" appId="a1" version="4.3.0" />);
    const sessions = await screen.findByRole("region", { name: "Crash-free sessions" });
    expect(sessions.textContent).toContain("99.40%");
    expect(await screen.findByText("+1.40 pts vs 4.2.1")).toBeTruthy();
    expect(screen.getByText("3m 40s")).toBeTruthy();
    expect(screen.getByText("median · p90 12m 05s")).toBeTruthy();
    expect(screen.getByText("Errored (a handled error)")).toBeTruthy();
    expect(screen.getByText("97.1%")).toBeTruthy();
    expect(screen.getByText("Store build (no update)")).toBeTruthy();
    expect(screen.getByText("Update #12")).toBeTruthy();
    expect(screen.getByRole("link", { name: "#142 StateError" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/issues/142");
    expect(screen.getAllByText("Adopted").length).toBeGreaterThan(0);
  });

  it("says when the release has no sessions in the period", async () => {
    reply("ListReleaseHealth", ok({ releases: [] }));
    reply("GetReleaseHealth", refused("not_found", "no sessions of this release in the period"));
    renderWithClient(<ReleasePage orgId="o1" appId="a1" version="9.9.9" />);
    expect(await screen.findByText(/No sessions of this release in the period|no sessions of this release/i)).toBeTruthy();
  });
});
