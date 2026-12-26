import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi, unavailable } from "../../../../../test-utils";
import { StorePage } from "./store-page";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const both = [
  { platform: "PLATFORM_ANDROID", kind: "google_play", status: "none", productionApproval: true },
  { platform: "PLATFORM_IOS", kind: "app_store_connect", status: "none", productionApproval: true },
];

function as(role: string) {
  reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Shop", myRole: role }] }));
}

describe("StorePage", () => {
  it("shows both connections and the CLI commands for each platform when nothing is recorded", async () => {
    as("ROLE_OWNER");
    reply("ListStoreConnections", ok({ connections: both, keysEnabled: true }));
    reply("ListStoreReleases", ok({ releases: [] }));
    reply("ListStoreActions", ok({ actions: [] }));
    renderWithClient(<StorePage orgId="o1" appId="a1" />);
    expect(await screen.findByRole("article", { name: "Google Play connection" })).toBeTruthy();
    expect(screen.getByRole("article", { name: "App Store Connect connection" })).toBeTruthy();
    expect(await screen.findByText(/patchpilot store upload --platform android --file app.aab --track internal/)).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "iOS" }));
    expect(screen.getByText(/patchpilot store submit --platform ios --version 1.2.0 --build 45 --phased/)).toBeTruthy();
    expect(screen.getByText(/exits with code 3/)).toBeTruthy();
    expect(await screen.findByText("No store change requests yet.")).toBeTruthy();
  });

  it("queues a rollout change that then waits for approval", async () => {
    as("ROLE_RELEASE_MANAGER");
    reply("ListStoreConnections", ok({ connections: [{ ...both[0], status: "ok", credentialHint: "ci@shop.iam.gserviceaccount.com" }], keysEnabled: true }));
    reply("ListStoreReleases", ok({ releases: [{ id: "r1", platform: "PLATFORM_ANDROID", version: "1.2.0", build: "45", track: "production", status: "in_progress", rolloutFraction: 0.1, source: "cli" }] }));
    reply("ListStoreActions", ok({ actions: [] }));
    reply("QueueStoreAction", ok({ action: { id: "act-1", state: "awaiting_approval" } }));
    renderWithClient(<StorePage orgId="o1" appId="a1" />);
    const row = (await screen.findByText("Rolling out")).closest("tr")!;
    expect(within(row).getByText("10%")).toBeTruthy();
    fireEvent.click(await within(row).findByRole("button", { name: "Change rollout" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Rollout (%)"), { target: { value: "50" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Change rollout" }));
    expect(await within(dialog).findByText(/^Waiting for approval/)).toBeTruthy();
    expect(bodies.QueueStoreAction?.[0]).toEqual({
      organizationId: "o1",
      appId: "a1",
      action: { platform: "PLATFORM_ANDROID", op: "rollout", track: "production", versionCodes: ["45"], userFraction: 0.5, appVersion: "1.2.0" },
    });
  });

  it("offers no actions to roles without store.manage", async () => {
    as("ROLE_VIEWER");
    reply("ListStoreConnections", ok({ connections: [{ ...both[0], status: "ok", credentialHint: "x@y" }], keysEnabled: true }));
    reply("ListStoreReleases", ok({ releases: [{ id: "r1", platform: "PLATFORM_ANDROID", version: "1.2.0", build: "45", track: "production", status: "in_progress", rolloutFraction: 0.1, source: "sync" }] }));
    reply("ListStoreActions", ok({ actions: [] }));
    renderWithClient(<StorePage orgId="o1" appId="a1" />);
    expect(await screen.findByText("Rolling out")).toBeTruthy();
    expect(screen.queryByRole("columnheader", { name: "Actions" })).toBeNull();
  });

  it("explains a load failure without the raw error", async () => {
    as("ROLE_OWNER");
    reply("ListStoreConnections", unavailable);
    renderWithClient(<StorePage orgId="o1" appId="a1" />);
    expect(await screen.findByText(/the store settings/)).toBeTruthy();
    expect(screen.queryByText(/10\.0\.0\.5/)).toBeNull();
  });
});
