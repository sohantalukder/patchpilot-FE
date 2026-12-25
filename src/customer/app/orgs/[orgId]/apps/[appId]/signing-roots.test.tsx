import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../test-utils";
import { SigningRoots } from "./signing-roots";

vi.mock("../../../../api", async () => ({ api: (await import("../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const id = (c: string) => c.repeat(64);
const later = "2099-01-01T00:00:00Z";
const v2 = {
  version: "2", current: true, createTime: "2026-12-20T10:00:00Z", expireTime: later, rootThreshold: 1, contentThreshold: 1, deploymentThreshold: 2,
  deploymentChannels: ["production", "staging"],
  keys: [{ keyId: id("a"), roles: ["root"] }, { keyId: id("b"), roles: ["content"] }, { keyId: id("c"), roles: ["deployment"] }],
};
const v1 = { ...v2, version: "1", current: false, keys: [{ keyId: id("d"), roles: ["root"] }] };

describe("SigningRoots", () => {
  it("shows the current root's keys by short ID and role, earlier versions folded, and the CLI hand-off", async () => {
    reply("ListRoots", ok({ roots: [v2, v1] }));
    renderWithClient(<SigningRoots orgId="o1" appId="a1" />);
    expect(await screen.findByRole("heading", { name: "Root version 2" })).toBeTruthy();
    expect(screen.getByText("In use")).toBeTruthy();
    expect(screen.getByText("bbbbbbbb…bbbbbbbb").getAttribute("title")).toBe(id("b"));
    expect(screen.getByRole("button", { name: "Copy content key ID" })).toBeTruthy();
    expect(screen.getAllByText(/Rollouts to production, staging need 2 deployment signatures/)).toHaveLength(2);
    expect(screen.getByText("Earlier versions (1)")).toBeTruthy();
    expect(screen.getByText("Replaced")).toBeTruthy();
    expect(screen.getByText("patchpilot root pull --out current.json")).toBeTruthy();
    expect(screen.getByRole("link", { name: "key rotation guide" }).getAttribute("href")).toContain("/signing#rotation");
  });

  it("says when the app has no root yet", async () => {
    reply("ListRoots", ok({ roots: [] }));
    renderWithClient(<SigningRoots orgId="o1" appId="a1" />);
    expect(await screen.findByText("No signing root yet.")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Upload the first root" })).toBeTruthy();
  });
});
