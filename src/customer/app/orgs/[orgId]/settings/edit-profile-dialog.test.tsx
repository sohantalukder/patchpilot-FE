import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "../../../session-gate";
import { calls, ok, refused, renderWithClient, reply, resetApi } from "../../../test-utils";
import { AccountDetails } from "./account-details";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

async function openDialog() {
  reply("GetMe", ok({ identityId: "i1", displayName: "Dev Customer", username: "dev", email: "dev@example.test", account: { editProfileInline: true } }));
  renderWithClient(
    <SessionGate returnTo="/orgs/o1/settings/account">
      <AccountDetails orgId="o1" />
    </SessionGate>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Edit profile" }));
}

describe("EditProfileDialog", () => {
  it("loads the profile from the provider and saves a change in place", async () => {
    reply("GetProfile", ok({ firstName: "Dev", lastName: "Customer", username: "dev" }));
    reply("UpdateProfile", ok({ firstName: "Ana", lastName: "Customer", username: "dev" }));
    await openDialog();
    const first = (await screen.findByLabelText("First name")) as HTMLInputElement;
    expect(first.value).toBe("Dev");
    expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(first, { target: { value: "Ana" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await vi.waitFor(() => expect(calls).toContain("UpdateProfile"));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("shows the provider's refusal, such as a taken username", async () => {
    reply("GetProfile", ok({ firstName: "Dev", lastName: "Customer", username: "dev" }));
    reply("UpdateProfile", refused("invalid_argument", "That username is taken."));
    await openDialog();
    fireEvent.change(await screen.findByLabelText("Username"), { target: { value: "taken" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("That username is taken.")).toBeTruthy();
  });

  it("asks to sign in again when the provider has signed the person out", async () => {
    reply("GetProfile", { status: 400, body: { code: "failed_precondition", message: "signed out" } });
    await openDialog();
    expect((await screen.findByRole("link", { name: "Sign in again" })).getAttribute("href")).toContain("/api/v1/auth/login?returnTo=");
    expect(screen.queryByLabelText("First name")).toBeNull();
  });
});
