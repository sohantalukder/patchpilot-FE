import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "../../../session-gate";
import { calls, ok, renderWithClient, reply, resetApi } from "../../../test-utils";
import { AccountSecurity } from "./account-security";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function show(twoFactor: Record<string, unknown>, account: Record<string, unknown> = {}) {
  reply("GetMe", ok({ identityId: "i1", twoFactor, account }));
  renderWithClient(
    <SessionGate returnTo="/orgs/o1/settings">
      <AccountSecurity />
    </SessionGate>,
  );
}

describe("AccountSecurity", () => {
  it("offers to turn two-factor on through the sign-in provider", async () => {
    show({ enabled: false, setupAvailable: true, requiredForStepUp: true });
    expect(await screen.findByText("Off")).toBeTruthy();
    expect(screen.getByText(/Approvals, exports and support access need it/)).toBeTruthy();
    const turnOn = screen.getByRole("link", { name: /Turn on/ });
    expect(turnOn.getAttribute("href")).toBe(`/api/v1/auth/login?returnTo=${encodeURIComponent(window.location.pathname)}&twoFactorSetup=true`);
  });

  it("shows on, and sends changes to the provider's own page", async () => {
    show({ enabled: true, setupAvailable: true, manageUrl: "https://idp.example.com/account/security" });
    expect(await screen.findByText("On")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Turn on/ })).toBeNull();
    const manage = screen.getByRole("link", { name: /Change or turn off/ });
    expect(manage.getAttribute("href")).toBe("https://idp.example.com/account/security");
    expect(manage.getAttribute("target")).toBe("_blank");
  });

  it("offers no turn-on button when the provider can't run setup", async () => {
    show({ enabled: false, setupAvailable: false });
    expect(await screen.findByText("Off")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Turn on|Set up/ })).toBeNull();
  });

  it("changes the password through the provider's own form, with the forgot-password way out", async () => {
    show({ enabled: false }, { changePassword: true });
    const link = await screen.findByRole("link", { name: "Change password" });
    expect(link.getAttribute("href")).toBe(`/api/v1/auth/login?returnTo=${encodeURIComponent(window.location.pathname)}&account=password`);
    expect(screen.getByText(/choose Forgot password on the sign-in page/)).toBeTruthy();
  });

  it("signs out everywhere after a confirmation", async () => {
    show({ enabled: true });
    reply("LogoutEverywhere", ok());
    fireEvent.click(await screen.findByRole("button", { name: "Sign out everywhere" }));
    fireEvent.click(screen.getByRole("button", { name: "Sign out on all devices" }));
    await waitFor(() => expect(calls).toContain("LogoutEverywhere"));
  });
});
