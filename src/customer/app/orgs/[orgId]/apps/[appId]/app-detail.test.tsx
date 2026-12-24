import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../test-utils";
import { AppDetail } from "./app-detail";

vi.mock("../../../../api", async () => ({ api: (await import("../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const fp = (c: string) => "rn1-" + c.repeat(64);
const app = {
  id: "a1", name: "Shop", slug: "shop",
  platforms: [{ platform: "PLATFORM_ANDROID", storeId: "com.example.shop" }],
  channels: [{ id: "c1", name: "production", protected: true }, { id: "c2", name: "staging" }],
};

describe("AppDetail", () => {
  it("shows platforms, protected channels, releases and runtimes", async () => {
    reply("GetApp", ok({ app }));
    reply("ListReleases", ok({
      releases: [{ id: "r1", platform: "PLATFORM_ANDROID", version: "1.4.0", build: "42", runtimeId: "rt1", fingerprint: fp("a"), registeredByToken: true, createTime: "2026-12-24T10:00:00Z" }],
    }));
    reply("ListRuntimes", ok({
      runtimes: [{ id: "rt1", platform: "PLATFORM_ANDROID", fingerprint: fp("a"), frameworkVersion: "0.89.1", engineVersion: "260318099.0.9", buildVariant: "release", releaseCount: 1 }],
    }));
    reply("ListUpdates", ok({}));
    reply("ListDeployments", ok({}));
    renderWithClient(<AppDetail orgId="o1" appId="a1" />);
    expect(await screen.findByRole("heading", { name: "Shop" })).toBeTruthy();
    expect(screen.getByText("com.example.shop")).toBeTruthy();
    expect(screen.getByText("Protected")).toBeTruthy();
    const table = await screen.findByRole("table");
    expect(within(table).getByText("1.4.0")).toBeTruthy();
    expect(within(table).getByText(/· CLI/)).toBeTruthy();
    expect(await screen.findByText(/React Native 0\.89\.1 · Hermes 260318099\.0\.9 · release/)).toBeTruthy();
    expect(screen.getByText("1 release", { exact: false })).toBeTruthy();
  });

  it("guides a new app to the CLI", async () => {
    reply("GetApp", ok({ app }));
    reply("ListReleases", ok({}));
    reply("ListRuntimes", ok({}));
    reply("ListUpdates", ok({}));
    reply("ListDeployments", ok({}));
    renderWithClient(<AppDetail orgId="o1" appId="a1" />);
    expect(await screen.findByText("No releases yet.")).toBeTruthy();
    expect(screen.getByText(/patchpilot init --app shop/)).toBeTruthy();
  });

  it("says not found for another organization's app", async () => {
    reply("GetApp", { status: 404, body: { code: "not_found", message: "not found" } });
    renderWithClient(<AppDetail orgId="o1" appId="zz" />);
    expect(await screen.findByRole("heading", { name: "App not found" })).toBeTruthy();
  });
});
