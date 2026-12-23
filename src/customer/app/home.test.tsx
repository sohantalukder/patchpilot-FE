import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Home } from "./home";
import { signInHref } from "./sign-in-card";
import { ok, renderWithClient, reply, resetApi, signedOut, unavailable } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("Home", () => {
  it("offers sign-in when the API reports no session", async () => {
    reply("GetMe", signedOut);
    renderWithClient(<Home />);
    const link = await screen.findByRole("link", { name: "Sign in" });
    expect(link.getAttribute("href")).toBe(signInHref);
  });

  it("treats an outage as an error, not a sign-out, and hides the raw error", async () => {
    reply("GetMe", unavailable);
    renderWithClient(<Home />);
    expect(await screen.findByText("We couldn't load your account.", {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
    expect(document.body.textContent).not.toContain("10.0.0.5");
  });

  it("shows the signed-in identity and an empty state for a new account", async () => {
    reply("GetMe", ok({ identityId: "i1", email: "ana@example.com", displayName: "Ana" }));
    reply("ListOrganizations", ok({ organizations: [] }));
    renderWithClient(<Home />);
    expect(await screen.findByText("Ana")).toBeTruthy();
    expect(await screen.findByText("You're not in any organization yet.")).toBeTruthy();
  });

  it("returns to sign-in when the session expires mid-use", async () => {
    reply("GetMe", ok({ identityId: "i1", displayName: "Ana" }), signedOut);
    reply("ListOrganizations", signedOut);
    renderWithClient(<Home />);
    expect(await screen.findByRole("link", { name: "Sign in" })).toBeTruthy();
    expect(screen.queryByText("Ana")).toBeNull();
  });
});
