import { Platform, type StoreConnection } from "@patchpilot/api/customer";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { ConnectionCard } from "./connection-card";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const conn = (c: Partial<StoreConnection>) =>
  ({ platform: Platform.ANDROID, kind: "google_play", status: "none", credentialHint: "", lastError: "", productionApproval: true, ...c }) as StoreConnection;
const owner = { connect: true, manage: true, setApproval: true };
const viewer = { connect: false, manage: false, setApproval: false };

describe("ConnectionCard", () => {
  it("offers Connect and explains CLI-only mode when no key is saved", () => {
    renderWithClient(<ConnectionCard orgId="o1" appId="a1" connection={conn({})} keysEnabled can={owner} />);
    expect(screen.getByText("Not connected")).toBeTruthy();
    expect(screen.getByText(/^CLI only/)).toBeTruthy();
    expect(screen.getByText(/Anyone holding the key can still act in the store's own console/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(screen.getByRole("form", { name: "Connect Google Play" })).toBeTruthy();
  });

  it("says saving keys is off on this server, with no Connect button", () => {
    renderWithClient(<ConnectionCard orgId="o1" appId="a1" connection={conn({})} keysEnabled={false} can={owner} />);
    expect(screen.getByText(/Saving keys is off on this server/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Connect" })).toBeNull();
  });

  it("shows only the hint and the failure for a saved key, and syncs", async () => {
    reply("SyncStore", ok({}));
    renderWithClient(<ConnectionCard orgId="o1" appId="a1" connection={conn({ status: "failing", credentialHint: "ci@shop.iam.gserviceaccount.com", lastError: "app not found in Play Console" })} keysEnabled can={owner} />);
    expect(screen.getByText("Failing")).toBeTruthy();
    expect(screen.getByText("ci@shop.iam.gserviceaccount.com")).toBeTruthy();
    expect(screen.getByText("app not found in Play Console")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Replace key" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sync now" }));
    expect(await screen.findByText(/Sync queued/)).toBeTruthy();
    expect(bodies.SyncStore?.[0]).toEqual({ organizationId: "o1", appId: "a1", platform: "PLATFORM_ANDROID" });
  });

  it("lets only owners flip production approval", async () => {
    reply("SetStoreProductionApproval", ok({ connection: {} }));
    const { unmount } = renderWithClient(<ConnectionCard orgId="o1" appId="a1" connection={conn({})} keysEnabled can={owner} />);
    fireEvent.click(screen.getByRole("switch", { name: "Require approval for production store actions" }));
    // proto3 JSON leaves out false, so "required: false" is a body with no required field.
    await waitFor(() => expect(bodies.SetStoreProductionApproval?.[0]).toEqual({ organizationId: "o1", appId: "a1", platform: "PLATFORM_ANDROID" }));
    unmount();
    renderWithClient(<ConnectionCard orgId="o1" appId="a1" connection={conn({ status: "ok", credentialHint: "x@y" })} keysEnabled can={viewer} />);
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.getByText("Production approval required")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Sync now|Replace key|Remove key/ })).toBeNull();
  });
});
