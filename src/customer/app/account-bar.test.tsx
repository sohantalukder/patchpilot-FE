import { useQuery } from "@tanstack/react-query";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AccountBar } from "./account-bar";
import { OrganizationList } from "./organization-list";
import { meQuery } from "./session";
import { SessionGate } from "./session-gate";
import { calls, ok, renderWithClient, reply, resetApi, signedOut, unavailable } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

/** Mirrors CustomerShell: the account bar beside the gated page, both reading the same session query. */
function Console() {
  const me = useQuery(meQuery);
  return (
    <>
      {me.isSuccess ? <AccountBar me={me.data} /> : null}
      <SessionGate returnTo="/">
        <OrganizationList />
      </SessionGate>
    </>
  );
}

/** Radix menus open on keyboard in jsdom; pointer events need layout jsdom lacks. */
function openMenu() {
  fireEvent.keyDown(screen.getByRole("button", { name: "Account menu" }), { key: "Enter" });
}

async function signedIn() {
  reply("GetMe", ok({ identityId: "i1", email: "ana@example.com", displayName: "Ana" }), signedOut);
  reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Acme", myRole: "ROLE_OWNER" }] }));
  renderWithClient(<Console />);
  expect(await screen.findByText("Acme")).toBeTruthy();
}

describe("AccountBar", () => {
  it("names the signed-in person and their email", async () => {
    await signedIn();
    openMenu();
    expect((await screen.findAllByText("Ana")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("ana@example.com").length).toBeGreaterThan(0);
  });

  it("signs out, then shows sign-in and drops account data", async () => {
    await signedIn();
    reply("Logout", ok());
    openMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "Sign out" }));
    expect(await screen.findByRole("link", { name: "Sign in" })).toBeTruthy();
    expect(screen.queryByText("Acme")).toBeNull();
    expect(calls).toContain("Logout");
  });

  it("keeps the console when sign-out fails, because the session is still valid", async () => {
    await signedIn();
    reply("Logout", unavailable);
    openMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "Sign out" }));
    expect(await screen.findByText("Sign-out failed. Try again.")).toBeTruthy();
    expect(screen.getByText("Acme")).toBeTruthy();
  });
});
