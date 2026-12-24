import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../test-utils";
import { DeploymentList } from "./deployment-list";

vi.mock("../../../../api", async () => ({ api: (await import("../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("DeploymentList", () => {
  it("shows channel, state as text and rollout", async () => {
    reply("ListDeployments", ok({
      deployments: [
        { id: "0190a000-0000-7000-8000-000000000301", platform: "PLATFORM_ANDROID", channel: "production", state: "DEPLOYMENT_STATE_ACTIVE", currentBasisPoints: 1000, maxBasisPoints: 2500, requestedByToken: true, createTime: "2026-12-25T10:00:00Z" },
        { id: "0190a000-0000-7000-8000-000000000302", platform: "PLATFORM_IOS", channel: "staging", state: "DEPLOYMENT_STATE_AWAITING_APPROVAL", maxBasisPoints: 10000, createTime: "2026-12-25T11:00:00Z" },
      ],
    }));
    renderWithClient(<DeploymentList orgId="o1" appId="a1" />);
    const table = await screen.findByRole("table");
    expect(within(table).getByText("Active")).toBeTruthy();
    expect(within(table).getByText("Awaiting approval")).toBeTruthy();
    expect(within(table).getByText("10% of 25%")).toBeTruthy();
    expect(within(table).getByRole("link", { name: "Deployment 0190a000-0000-7000-8000-000000000301" }).getAttribute("href")).toBe(
      "/orgs/o1/apps/a1/deployments/0190a000-0000-7000-8000-000000000301",
    );
  });

  it("explains where deployments come from", async () => {
    reply("ListDeployments", ok({}));
    renderWithClient(<DeploymentList orgId="o1" appId="a1" />);
    expect(await screen.findByText("No deployments yet.")).toBeTruthy();
  });
});
