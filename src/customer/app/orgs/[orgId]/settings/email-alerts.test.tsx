import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "../../../session-gate";
import { calls, ok, refused, renderWithClient, reply, resetApi } from "../../../test-utils";
import { EmailAlerts } from "./email-alerts";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const available = ["deployment.approval_requested", "deployment.paused", "guardrail.paused", "issue.created"];

function show(eventTypes: string[]) {
  reply("GetMe", ok({ identityId: "i1", email: "dev@example.test", twoFactor: {} }));
  reply("GetEmailAlerts", ok({ eventTypes, available }));
  renderWithClient(
    <SessionGate returnTo="/orgs/o1/settings/notifications">
      <EmailAlerts orgId="o1" />
    </SessionGate>,
  );
}

describe("EmailAlerts", () => {
  it("shows only the offered events, in their groups, with where mail goes", async () => {
    show(["deployment.paused"]);
    expect(await screen.findByText("dev@example.test")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Deployments" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Rollout safety" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Plan usage" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Stability" })).toBeTruthy();
    expect(screen.getByRole("switch", { name: "Email me: New stability issue" }).getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("switch", { name: "Email me: Deployment paused" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("switch", { name: "Email me: Deployment waiting for approval" }).getAttribute("aria-checked")).toBe("false");
  });

  it("saves the whole choice when a switch flips", async () => {
    show(["deployment.paused"]);
    reply("SetEmailAlerts", ok({ eventTypes: ["deployment.paused", "guardrail.paused"], available }));
    fireEvent.click(await screen.findByRole("switch", { name: "Email me: Guardrail paused a rollout" }));
    await waitFor(() => expect(screen.getByRole("switch", { name: "Email me: Guardrail paused a rollout" }).getAttribute("aria-checked")).toBe("true"));
    expect(calls).toContain("SetEmailAlerts");
    expect(await screen.findByText("2 on · Saved")).toBeTruthy();
  });

  it("turns everything off in one press and says why a save failed", async () => {
    show(["deployment.paused", "guardrail.paused"]);
    reply("SetEmailAlerts", refused("invalid_argument", "you can't get email for quota.threshold"));
    fireEvent.click(await screen.findByRole("button", { name: "Turn all off" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("switch", { name: "Email me: Deployment paused" }).getAttribute("aria-checked")).toBe("true");
  });
});
