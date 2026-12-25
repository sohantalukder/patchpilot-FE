import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { GuardrailPanel } from "./guardrail-panel";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const deployment = (guardrail?: { maxRollbackBasisPoints: number; minStarts: number }) =>
  ({ id: "d1", guardrail }) as unknown as Parameters<typeof GuardrailPanel>[0]["deployment"];

describe("GuardrailPanel", () => {
  it("turns a guardrail on with the rate in basis points", async () => {
    reply("SetDeploymentGuardrail", ok({ deployment: {} }));
    renderWithClient(<GuardrailPanel orgId="o1" appId="a1" deployment={deployment()} />);
    expect(screen.getByText(/Off\./)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Pause above (% rolled back)"), { target: { value: "2.5" } });
    fireEvent.click(screen.getByRole("button", { name: "Turn on" }));
    await vi.waitFor(() => expect(bodies.SetDeploymentGuardrail?.[0]).toMatchObject({ deploymentId: "d1", guardrail: { maxRollbackBasisPoints: 250, minStarts: 500 } }));
  });

  it("refuses a sample under 100 before calling the API", () => {
    renderWithClient(<GuardrailPanel orgId="o1" appId="a1" deployment={deployment()} />);
    fireEvent.change(screen.getByLabelText("Pause above (% rolled back)"), { target: { value: "5" } });
    fireEvent.change(screen.getByLabelText("After (started installations)"), { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: "Turn on" }));
    expect(screen.getByText("Between 100 and 1,000,000.")).toBeTruthy();
    expect(bodies.SetDeploymentGuardrail).toBeUndefined();
  });

  it("describes an active guardrail and turns it off", async () => {
    reply("SetDeploymentGuardrail", ok({ deployment: {} }));
    renderWithClient(<GuardrailPanel orgId="o1" appId="a1" deployment={deployment({ maxRollbackBasisPoints: 1000, minStarts: 200 })} />);
    expect(screen.getByText("10%")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Turn off" }));
    await vi.waitFor(() => expect(bodies.SetDeploymentGuardrail?.[0]).toMatchObject({ guardrail: { minStarts: 200 } }));
  });

  it("explains a refusal from the API", async () => {
    reply("SetDeploymentGuardrail", { status: 403, body: { code: "permission_denied", message: "no" } });
    renderWithClient(<GuardrailPanel orgId="o1" appId="a1" deployment={deployment()} />);
    fireEvent.change(screen.getByLabelText("Pause above (% rolled back)"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Turn on" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Your role can't change");
  });
});
