import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SupportView } from "./support-view";
import { ok, renderWithClient, reply, resetApi } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("SupportView", () => {
  it("shows the organization's apps, deployments and activity read-only", async () => {
    reply("GetSupportView", ok({
      organizationName: "Acme",
      expireTime: "2026-12-25T14:00:00Z",
      apps: [{ id: "a1", name: "Shop", framework: "react-native", channels: [{ id: "c1", name: "production", approvalRequired: true }] }],
      deployments: [
        { id: "d1", appId: "a1", channelId: "c1", platform: "android", updateNumber: 12, state: "active", maxBasisPoints: 2500, createTime: "2026-12-25T09:00:00Z" },
        { id: "d2", appId: "a1", channelId: "c1", platform: "android", revisionNumber: 3, state: "active", maxBasisPoints: 10000, createTime: "2026-12-25T10:00:00Z" },
      ],
      auditEvents: [{ occurTime: "2026-12-25T09:30:00Z", action: "deployment.pause", outcome: "success", actorType: "identity" }],
    }));
    renderWithClient(<SupportView orgId="o1" />);
    expect(await screen.findByRole("heading", { name: "Acme" })).toBeTruthy();
    expect(screen.getByText("production (approval)")).toBeTruthy();
    expect(screen.getByText("Update #12")).toBeTruthy();
    expect(screen.getByText("Data · Revision #3")).toBeTruthy();
    expect(screen.getByText("25%")).toBeTruthy();
    expect(screen.getByText("deployment.pause")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /pause|resume|withdraw|deploy/i })).toBeNull();
  });

  it("says plainly when there is no active access", async () => {
    reply("GetSupportView", { status: 404, body: { code: "not_found", message: "x" } });
    renderWithClient(<SupportView orgId="o1" />);
    expect(await screen.findByText("No active access to this organization.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to support access" }).getAttribute("href")).toBe("/support");
  });
});
