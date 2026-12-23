import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OrganizationList } from "./organization-list";
import { SessionGate } from "./session-gate";
import { calls, ok, renderWithClient, reply, resetApi, signedOut, unavailable } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

async function signedIn() {
  reply("GetMe", ok({ identityId: "i1", email: "ana@example.com", displayName: "Ana" }), signedOut);
  reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Acme", myRole: "ROLE_OWNER" }] }));
  renderWithClient(
    <SessionGate returnTo="/">
      <OrganizationList />
    </SessionGate>,
  );
  expect(await screen.findByText("Acme")).toBeTruthy();
}

describe("AccountBar", () => {
  it("signs out, then shows sign-in and drops account data", async () => {
    await signedIn();
    reply("Logout", ok());
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("link", { name: "Sign in" })).toBeTruthy();
    expect(screen.queryByText("Acme")).toBeNull();
    expect(calls).toContain("Logout");
  });

  it("keeps the console when sign-out fails, because the session is still valid", async () => {
    await signedIn();
    reply("Logout", unavailable);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByText("Sign-out failed. Try again.")).toBeTruthy();
    expect(screen.getByText("Acme")).toBeTruthy();
  });
});
