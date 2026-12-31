import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { StabilityPage } from "./stability-page";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const app = { id: "a1", name: "Shop", framework: "FRAMEWORK_FLUTTER", platforms: [{ platform: "PLATFORM_ANDROID" }] };

function as(role: string) {
  reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Shop", myRole: role }] }));
  reply("GetApp", ok({ app }));
}

describe("StabilityPage", () => {
  it("lets an owner turn monitoring on, then shows how to add the SDK", async () => {
    as("ROLE_OWNER");
    reply("GetMonitoringSetup", ok({ monitoring: "paused" }));
    reply("SetMonitoring", ok({ monitoring: "on", updateTime: "2026-12-31T10:00:00Z" }));
    renderWithClient(<StabilityPage orgId="o1" appId="a1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Turn monitoring on" }));
    expect(await screen.findByText(/patchpilot monitor embed --platform android/)).toBeTruthy();
    expect(bodies.SetMonitoring?.[0]).toMatchObject({ organizationId: "o1", appId: "a1", monitoring: "on" });
    expect(screen.getByRole("button", { name: "Pause monitoring" })).toBeTruthy();
  });

  it("tells a developer who can turn it on", async () => {
    as("ROLE_DEVELOPER");
    reply("GetMonitoringSetup", ok({ monitoring: "paused" }));
    renderWithClient(<StabilityPage orgId="o1" appId="a1" />);
    expect(await screen.findByText("Ask an owner or admin to turn monitoring on.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Turn monitoring on" })).toBeNull();
  });

  it("marks setup complete once a test error arrived", async () => {
    as("ROLE_VIEWER");
    reply("GetMonitoringSetup", ok({ monitoring: "on", sdkSeenTime: "2026-12-31T10:00:00Z", firstRecordDay: "2026-12-31", testErrorTime: "2026-12-31T10:01:00Z" }));
    renderWithClient(<StabilityPage orgId="o1" appId="a1" />);
    expect(await screen.findByRole("heading", { name: "Setup complete" })).toBeTruthy();
    expect(screen.getByText(/first record on 2026-12-31/)).toBeTruthy();
    expect(screen.getAllByText("(done)")).toHaveLength(4);
    expect(screen.queryByRole("heading", { name: "Source maps" })).toBeNull();
    expect(screen.getByText("Setup complete").closest("summary")).toBeTruthy();
  });

  it("lists the issues under Setup and links Sessions and devices", async () => {
    as("ROLE_VIEWER");
    reply("GetMonitoringSetup", ok({ monitoring: "on", sdkSeenTime: "2026-12-31T10:00:00Z", firstRecordDay: "2026-12-31", testErrorTime: "2026-12-31T10:01:00Z" }));
    reply("ListIssues", ok({ issues: [{ number: 1, type: "TypeError", state: "unresolved", daily: ["1"] }] }));
    renderWithClient(<StabilityPage orgId="o1" appId="a1" />);
    expect(await screen.findByRole("link", { name: "#1 TypeError" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Issues" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Sessions and devices" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/installations");
  });

  it("adds the source map step and list for React Native apps", async () => {
    reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Shop", myRole: "ROLE_VIEWER" }] }));
    reply("GetApp", ok({ app: { ...app, framework: "FRAMEWORK_REACT_NATIVE" } }));
    reply(
      "GetMonitoringSetup",
      ok({ monitoring: "on", sdkSeenTime: "2026-12-31T10:00:00Z", firstRecordDay: "2026-12-31", testErrorTime: "2026-12-31T10:01:00Z", newestBundleSha256: "d".repeat(64), newestBundleAppVersion: "1.4.0", newestBundleMap: "processing" }),
    );
    reply("ListSymbolFiles", ok({ files: [{ bundleSha256: "d".repeat(64), platform: "android", status: "processing" }] }));
    renderWithClient(<StabilityPage orgId="o1" appId="a1" />);
    expect(await screen.findByText("Upload source maps")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Setup" })).toBeTruthy();
    expect(screen.getByText(/Its map: processing/)).toBeTruthy();
    expect(screen.getByText(/patchpilot symbols upload --platform android/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Source maps" })).toBeTruthy();
    expect(await screen.findByText("Processing")).toBeTruthy();
  });

  it("says a release build reports its bundle before any did", async () => {
    reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Shop", myRole: "ROLE_VIEWER" }] }));
    reply("GetApp", ok({ app: { ...app, framework: "FRAMEWORK_REACT_NATIVE" } }));
    reply("GetMonitoringSetup", ok({ monitoring: "on", sdkSeenTime: "2026-12-31T10:00:00Z", firstRecordDay: "2026-12-31", testErrorTime: "2026-12-31T10:01:00Z" }));
    reply("ListSymbolFiles", ok({}));
    renderWithClient(<StabilityPage orgId="o1" appId="a1" />);
    expect(await screen.findByText(/debug builds don't/)).toBeTruthy();
  });

  it("explains a billing member's lockout", async () => {
    as("ROLE_BILLING");
    reply("GetMonitoringSetup", refused("permission_denied", "your role does not allow this"));
    renderWithClient(<StabilityPage orgId="o1" appId="a1" />);
    expect(await screen.findByText("Your role can't see monitoring.")).toBeTruthy();
  });
});
