import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { calls, ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { UpdateProblems } from "./update-problems";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const device = (id: string, problem: string, tries = 0, osVersion = "", sdkVersion = "") => ({
  osVersion,
  sdkVersion,
  installationId: id,
  platform: "PLATFORM_ANDROID",
  runtimeId: "r1",
  channel: "production",
  problem,
  tries,
  firstSeen: "2026-12-26T10:00:00Z",
  lastSeen: "2026-12-26T12:00:00Z",
});
const runtimes = [{ id: "r1", platform: "PLATFORM_ANDROID", frameworkVersion: "0.79.2", versions: ["4.2.0"] }];

function show(role = "ROLE_OWNER") {
  reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Acme", myRole: role }] }));
  reply("GetUpdateProblems", ok({ counts: [{ problem: "download.network", installations: 3 }, { problem: "rollback.unhealthy", installations: 1 }], windowDays: 30 }));
  reply("ListProblemDevices", ok({ devices: [device("a91f00000000000000c2e7", "download.network", 3, "14", "0.2.0"), device("install-bbbb", "rollback.unhealthy")], runtimes }));
  renderWithClient(<UpdateProblems orgId="o1" appId="a1" updateId="u1" />);
}

describe("UpdateProblems", () => {
  it("shows problems by reason with their fix and the affected installations, IDs shortened", async () => {
    show();
    expect(await screen.findByText("Crashed before confirming", { selector: "span" })).toBeTruthy();
    expect(screen.getByText(/didn't call markHealthy/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Download failed/ }).textContent).toContain("3");
    expect(await screen.findByText("a91f…c2e7")).toBeTruthy();
    expect(screen.getByText("3 failed downloads")).toBeTruthy();
    expect(screen.getByText("Android 14 · production")).toBeTruthy();
    expect(screen.getByText("SDK 0.2.0")).toBeTruthy();
    expect(screen.getAllByText("4.2.0 · RN 0.79.2").length).toBe(2);
    fireEvent.click(screen.getByRole("button", { name: /Rolled back/ }));
    expect(screen.queryByText(/device was offline/)).toBeNull();
  });

  it("opens an installation's history and lets an owner delete its data", async () => {
    show();
    reply("GetInstallationTimeline", ok({ events: [{ type: "update_download_failed", updateNumber: 4, error: "network", platform: "PLATFORM_ANDROID", runtimeId: "r1", channel: "production", time: "2026-12-26T12:00:00Z" }], runtimes, windowDays: 30 }));
    reply("DeleteInstallationData", ok({ deletedEvents: 1 }));
    fireEvent.click(await screen.findByRole("button", { name: "History of installation a91f…c2e7" }));
    expect(await screen.findByText("Download of Update #4 failed: No network")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Delete data" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete this installation's data" }));
    await waitFor(() => expect(calls).toContain("DeleteInstallationData"));
  });

  it("offers no deletion to a developer", async () => {
    show("ROLE_DEVELOPER");
    reply("GetInstallationTimeline", ok({ events: [], runtimes: [], windowDays: 30 }));
    fireEvent.click(await screen.findByRole("button", { name: "History of installation install-bbbb" }));
    expect(await screen.findByText(/Covers the last 30 days/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Delete data" })).toBeNull();
  });
});
