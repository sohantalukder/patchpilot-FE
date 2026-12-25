import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { DeployForm } from "./deploy-form";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  resetApi();
  push.mockReset();
});
afterEach(cleanup);

const app = { id: "a1", name: "Shop", slug: "shop", platforms: [], channels: [{ id: "c1", name: "production", protected: true }, { id: "c2", name: "staging" }] };

describe("DeployForm", () => {
  it("requests a deployment with the rollout in basis points and opens it", async () => {
    reply("GetApp", ok({ app }));
    reply("CreateDeployment", ok({ deployment: { id: "d1", channel: "production", state: "DEPLOYMENT_STATE_AWAITING_APPROVAL" } }));
    renderWithClient(<DeployForm orgId="o1" appId="a1" updateId="u1" />);
    expect(await screen.findByText(/another member must approve/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Largest rollout (%)"), { target: { value: "2.5" } });
    fireEvent.click(screen.getByRole("button", { name: "Request deployment" }));
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/orgs/o1/apps/a1/deployments/d1"));
    expect(bodies.CreateDeployment?.[0]).toMatchObject({ organizationId: "o1", appId: "a1", updateId: "u1", channel: "production", maxBasisPoints: 250 });
  });

  it("checks the percentage before asking the API", async () => {
    reply("GetApp", ok({ app }));
    renderWithClient(<DeployForm orgId="o1" appId="a1" updateId="u1" />);
    await vi.waitFor(() => expect(screen.getByLabelText("Channel").textContent).toContain("production"));
    fireEvent.change(screen.getByLabelText("Largest rollout (%)"), { target: { value: "150" } });
    fireEvent.click(screen.getByRole("button", { name: "Request deployment" }));
    expect(await screen.findByText("A rollout is between 0.01% and 100%.")).toBeTruthy();
    expect(bodies.CreateDeployment).toBeUndefined();
  });
});
