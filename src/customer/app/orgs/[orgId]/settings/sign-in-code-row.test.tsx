import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "../../../session-gate";
import { calls, ok, refused, renderWithClient, reply, resetApi } from "../../../test-utils";
import { SignInCodeRow } from "./sign-in-code-row";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function show(signInCode?: Record<string, unknown>) {
  reply("GetMe", ok({ identityId: "i1", twoFactor: {}, signInCode }));
  renderWithClient(
    <SessionGate returnTo="/orgs/o1/settings/security">
      <p>ready</p>
      <SignInCodeRow />
    </SessionGate>,
  );
}

describe("SignInCodeRow", () => {
  it("stays hidden when the server sends no sign-in codes", async () => {
    show({ available: false, on: true });
    await screen.findByText("ready");
    expect(screen.queryByText("Email code at sign-in")).toBeNull();
  });

  it("turns the code off only after a confirmation", async () => {
    show({ available: true, on: true });
    expect(await screen.findByText("On")).toBeTruthy();
    reply("SetSignInCode", ok());
    fireEvent.click(screen.getByRole("button", { name: "Turn off" }));
    expect(calls).not.toContain("SetSignInCode");
    fireEvent.click(screen.getByRole("button", { name: "Sign in with password only" }));
    await waitFor(() => expect(calls).toContain("SetSignInCode"));
  });

  it("asks for a fresh sign-in when the API wants one", async () => {
    show({ available: true, on: true });
    reply("SetSignInCode", refused("failed_precondition", "sign in again with a second factor to turn off the sign-in code"));
    fireEvent.click(await screen.findByRole("button", { name: "Turn off" }));
    fireEvent.click(screen.getByRole("button", { name: "Sign in with password only" }));
    const link = await screen.findByRole("link", { name: "sign in again" });
    expect(link.getAttribute("href")).toBe(`/api/v1/auth/login?returnTo=${encodeURIComponent(window.location.pathname)}&reauth=true`);
  });

  it("warns while off and turns back on in one press", async () => {
    show({ available: true, on: false });
    expect(await screen.findByText(/password alone/)).toBeTruthy();
    reply("SetSignInCode", ok());
    fireEvent.click(screen.getByRole("button", { name: "Turn on" }));
    await waitFor(() => expect(calls).toContain("SetSignInCode"));
  });
});
