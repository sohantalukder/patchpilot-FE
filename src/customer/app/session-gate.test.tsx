import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OrganizationList } from "./organization-list";
import { SessionGate } from "./session-gate";
import { signInHref } from "./sign-in-card";
import { ok, renderWithClient, reply, resetApi, signedOut, unavailable } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function renderGate(returnTo = "/") {
  return renderWithClient(
    <SessionGate returnTo={returnTo}>
      <OrganizationList />
    </SessionGate>,
  );
}

describe("SessionGate", () => {
  it("offers sign-in that returns to the page when the API reports no session", async () => {
    reply("GetMe", signedOut);
    renderGate("/orgs/o1");
    const link = await screen.findByRole("link", { name: "Sign in" });
    expect(link.getAttribute("href")).toBe(signInHref("/orgs/o1"));
    expect(link.getAttribute("href")).toBe("/api/v1/auth/login?returnTo=%2Forgs%2Fo1");
  });

  it("treats an outage as an error, not a sign-out, and hides the raw error", async () => {
    reply("GetMe", unavailable);
    renderGate();
    expect(await screen.findByText("We couldn't load your account.", {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
    expect(document.body.textContent).not.toContain("10.0.0.5");
  });

  it("explains a refused origin instead of calling it an outage", async () => {
    reply("GetMe", { status: 403, body: { code: "permission_denied", message: "request origin not allowed" } });
    renderGate();
    expect(await screen.findByText("This address isn't accepted by the API.")).toBeTruthy();
    expect(screen.queryByText("We couldn't load your account.")).toBeNull();
    expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
    expect(document.body.textContent).not.toContain("request origin not allowed");
  });

  it("shows the page, with an empty state for a new account", async () => {
    reply("GetMe", ok({ identityId: "i1", email: "ana@example.com", displayName: "Ana" }));
    reply("ListOrganizations", ok({ organizations: [] }));
    renderGate();
    expect(await screen.findByRole("heading", { name: "Organizations" })).toBeTruthy();
    expect(await screen.findByText("You're not in any organization yet.")).toBeTruthy();
  });

  it("returns to sign-in when the session expires mid-use", async () => {
    reply("GetMe", ok({ identityId: "i1", displayName: "Ana" }), signedOut);
    reply("ListOrganizations", signedOut);
    renderGate();
    expect(await screen.findByRole("link", { name: "Sign in" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Organizations" })).toBeNull();
  });
});
