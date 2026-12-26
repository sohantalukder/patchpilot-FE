import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "./session-gate";
import { StepUpNotice } from "./step-up-notice";
import { ok, renderWithClient, reply, resetApi } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function show(twoFactor: Record<string, unknown>, signInCode?: Record<string, unknown>) {
  reply("GetMe", ok({ identityId: "i1", twoFactor, signInCode }));
  renderWithClient(
    <SessionGate returnTo="/x">
      <StepUpNotice returnTo="/orgs/o1/settings" then="download the export" />
    </SessionGate>,
  );
}

describe("StepUpNotice", () => {
  it("asks for a fresh sign-in when two-factor isn't required", async () => {
    show({ enabled: false, requiredForStepUp: false });
    const link = await screen.findByRole("link", { name: "sign in again" });
    expect(link.getAttribute("href")).toBe(`/api/v1/auth/login?returnTo=${encodeURIComponent("/orgs/o1/settings")}&reauth=true`);
  });

  it("asks someone without two-factor to turn it on, not to sign in again", async () => {
    show({ enabled: false, requiredForStepUp: true, setupAvailable: true });
    const link = await screen.findByRole("link", { name: "Turn it on" });
    expect(link.getAttribute("href")).toBe(`/api/v1/auth/login?returnTo=${encodeURIComponent("/orgs/o1/settings")}&twoFactorSetup=true`);
    expect(screen.queryByRole("link", { name: "sign in again" })).toBeNull();
  });

  it("asks for a fresh sign-in when the emailed code counts as two-factor", async () => {
    show({ enabled: false, requiredForStepUp: true, setupAvailable: true }, { available: true, on: false });
    expect(await screen.findByRole("link", { name: "sign in again" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Turn it on" })).toBeNull();
  });

  it("asks someone who has two-factor for a fresh sign-in", async () => {
    show({ enabled: true, requiredForStepUp: true, setupAvailable: true });
    expect(await screen.findByRole("link", { name: "sign in again" })).toBeTruthy();
  });
});
