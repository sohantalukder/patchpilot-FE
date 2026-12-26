import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "../../../session-gate";
import { ok, renderWithClient, reply, resetApi } from "../../../test-utils";
import { AccountDetails } from "./account-details";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function show(me: Record<string, unknown>) {
  reply("GetMe", ok({ identityId: "i1", ...me }));
  renderWithClient(
    <SessionGate returnTo="/orgs/o1/settings/account">
      <AccountDetails />
    </SessionGate>,
  );
}

describe("AccountDetails", () => {
  it("shows name, username and verified email, and opens the provider's forms", async () => {
    show({ displayName: "Dev Customer", username: "dev-customer", email: "dev@example.test", account: { editProfile: true, changeEmail: true, changePassword: true } });
    expect(await screen.findByText("@dev-customer · dev@example.test")).toBeTruthy();
    expect(screen.getByText("Verified")).toBeTruthy();
    const here = encodeURIComponent(window.location.pathname);
    for (const [name, kind] of [["Edit profile", "profile"], ["Change email", "email"], ["Change password", "password"]]) {
      expect(screen.getByRole("link", { name }).getAttribute("href")).toBe(`/api/v1/auth/login?returnTo=${here}&account=${kind}`);
    }
    expect(screen.getByText(/Forgot password on the sign-in page/)).toBeTruthy();
  });

  it("falls back to the provider's account page, or offers nothing it can't do", async () => {
    show({ displayName: "Ana", email: "", account: {}, twoFactor: { manageUrl: "https://idp.example.com/account" } });
    expect(await screen.findByText("No verified email")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Change password/ }).getAttribute("href")).toBe("https://idp.example.com/account");
    cleanup();
    resetApi();
    show({ displayName: "Ana", account: {} });
    await screen.findAllByText("Ana");
    expect(screen.queryByRole("link", { name: /Change|Edit/ })).toBeNull();
  });
});
