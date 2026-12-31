import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, calls, ok, renderWithClient, reply, resetApi, choose } from "../../test-utils";
import { ApiTokens } from "./api-tokens";

vi.mock("../../api", async () => ({ api: (await import("../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const secret = "pp_live_" + "s".repeat(40);
const active = { id: "t1", name: "GitHub Actions", prefix: "pp_abc12345", scopes: ["org:read"], expireTime: "2099-01-01T00:00:00Z" };
const revoked = { id: "t2", name: "Old laptop", prefix: "pp_def67890", scopes: ["org:read"], expireTime: "2099-01-01T00:00:00Z", revokeTime: "2026-12-01T00:00:00Z" };
const expired = { id: "t3", name: "Trial", prefix: "pp_ghi13579", scopes: ["org:read"], expireTime: "2026-01-01T00:00:00Z", lastUseTime: "2025-12-31T00:00:00Z" };

describe("ApiTokens", () => {
  it("lists tokens with status, and offers revoke only for active ones", async () => {
    reply("ListApiTokens", ok({ apiTokens: [active, revoked, expired] }));
    renderWithClient(<ApiTokens orgId="o1" />);
    const list = await screen.findByRole("list", { name: "API tokens" });
    expect(within(list).getAllByRole("button", { name: "Revoke" })).toHaveLength(1);
    expect(within(list).getByText("Revoked")).toBeTruthy();
    expect(within(list).getByText("Expired")).toBeTruthy();
    expect(within(list).getAllByText(/^Never used/)).toHaveLength(2);
  });

  it("validates the name before calling the API", async () => {
    reply("ListApiTokens", ok({}));
    renderWithClient(<ApiTokens orgId="o1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Create token" }));
    expect(screen.getByText("Enter a name for the token.")).toBeTruthy();
    expect(calls).not.toContain("CreateApiToken");
  });

  it("creates with the chosen lifetime, shows the secret once, then forgets it", async () => {
    reply("ListApiTokens", ok({}), ok({ apiTokens: [active] }));
    reply("CreateApiToken", ok({ apiToken: active, secret }));
    renderWithClient(<ApiTokens orgId="o1" />);
    fireEvent.change(await screen.findByLabelText("Token name"), { target: { value: " GitHub Actions " } });
    await choose(screen.getByLabelText("Expires after"), "30 days");
    fireEvent.click(screen.getByRole("button", { name: "Create token" }));
    expect(((await screen.findByLabelText("Token")) as HTMLInputElement).value).toBe(secret);
    expect(await screen.findByText("GitHub Actions", { selector: "li p", exact: false })).toBeTruthy();
    expect(bodies.CreateApiToken?.[0]).toMatchObject({ name: "GitHub Actions", lifetimeDays: 30, scopes: ["apps:read", "releases:write"] });

    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(document.body.textContent).not.toContain(secret);
  });

  it("offers the Data, Store and source map scopes the CLI needs", async () => {
    reply("ListApiTokens", ok({}));
    reply("CreateApiToken", ok({ apiToken: active, secret }));
    renderWithClient(<ApiTokens orgId="o1" />);
    fireEvent.change(await screen.findByLabelText("Token name"), { target: { value: "Data CI" } });
    fireEvent.click(screen.getByLabelText(/Read data schemas/));
    fireEvent.click(screen.getByLabelText(/Create schemas, draft revisions/));
    fireEvent.click(screen.getByLabelText(/Read store releases/));
    fireEvent.click(screen.getByLabelText(/Report store results/));
    fireEvent.click(screen.getByLabelText(/Upload source maps/));
    fireEvent.click(screen.getByRole("button", { name: "Create token" }));
    await screen.findByLabelText("Token");
    expect(bodies.CreateApiToken?.[0]).toMatchObject({ scopes: ["apps:read", "releases:write", "data:read", "data:write", "store:read", "store:write", "symbols:write"] });
  });

  it("sends the scopes chosen and needs at least one", async () => {
    reply("ListApiTokens", ok({}));
    reply("CreateApiToken", ok({ apiToken: active, secret }));
    renderWithClient(<ApiTokens orgId="o1" />);
    fireEvent.change(await screen.findByLabelText("Token name"), { target: { value: "Reader" } });
    fireEvent.click(screen.getByLabelText(/Register store builds/));
    fireEvent.click(screen.getByLabelText(/Read apps, runtimes and releases/));
    fireEvent.click(screen.getByRole("button", { name: "Create token" }));
    expect(screen.getByText("Choose at least one scope.")).toBeTruthy();
    expect(calls).not.toContain("CreateApiToken");
    fireEvent.click(screen.getByLabelText(/Read this organization's name/));
    fireEvent.click(screen.getByRole("button", { name: "Create token" }));
    await screen.findByLabelText("Token");
    expect(bodies.CreateApiToken?.[0]).toMatchObject({ scopes: ["org:read"] });
  });

  it("revokes after confirmation", async () => {
    reply("ListApiTokens", ok({ apiTokens: [active] }), ok({ apiTokens: [{ ...active, revokeTime: "2026-12-24T00:00:00Z" }] }));
    reply("RevokeApiToken", ok());
    renderWithClient(<ApiTokens orgId="o1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Revoke" }));
    fireEvent.click(screen.getByRole("button", { name: "Revoke GitHub Actions" }));
    expect(await screen.findByText(/Revoked/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Revoke" })).toBeNull();
  });
});
