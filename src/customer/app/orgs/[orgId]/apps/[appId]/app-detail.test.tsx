import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../test-utils";
import { AppDetail } from "./app-detail";
import { ReleaseHistory } from "./release-history";
import { RuntimeList } from "./runtime-list";

vi.mock("../../../../api", async () => ({ api: (await import("../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const fp = (c: string) => "rn1-" + c.repeat(64);
const app = {
  id: "a1", name: "Shop", slug: "shop",
  platforms: [{ platform: "PLATFORM_ANDROID", storeId: "com.example.shop" }],
  channels: [{ id: "c1", name: "production", protected: true }, { id: "c2", name: "staging" }],
};

describe("AppDetail overview", () => {
  it("shows platforms, protected channels and what is live", async () => {
    reply("GetApp", ok({ app }));
    reply("ListUpdates", ok({ updates: [{ id: "u1234567890abcdef", platform: "PLATFORM_ANDROID", status: "UPDATE_STATUS_SIGNED" }] }));
    reply("ListDeployments", ok({
      deployments: [{ id: "d1", updateId: "u1234567890abcdef", channel: "production", platform: "PLATFORM_ANDROID", state: "DEPLOYMENT_STATE_ACTIVE", currentBasisPoints: 1000, maxBasisPoints: 5000 }],
    }));
    renderWithClient(<AppDetail orgId="o1" appId="a1" />);
    expect(await screen.findByRole("heading", { name: "Shop" })).toBeTruthy();
    expect(screen.getByText("com.example.shop")).toBeTruthy();
    expect(screen.getByText("Protected")).toBeTruthy();
    const live = await screen.findByRole("region", { name: "Live rollouts" });
    expect(await within(live).findByRole("link", { name: /on production/ })).toBeTruthy();
    expect(within(live).getByText("Active")).toBeTruthy();
    const recent = screen.getByRole("region", { name: "Recent updates" });
    expect(within(recent).getByRole("link", { name: "Update u1234567890abcdef" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/updates/u1234567890abcdef");
  });

  it("guides a new app to the CLI", async () => {
    reply("GetApp", ok({ app }));
    reply("ListUpdates", ok({}));
    reply("ListDeployments", ok({}));
    renderWithClient(<AppDetail orgId="o1" appId="a1" />);
    expect(await screen.findByText("No updates yet.")).toBeTruthy();
    expect(screen.getByText(/patchpilot init --app shop/)).toBeTruthy();
    expect(await screen.findByText("Nothing is rolling out.")).toBeTruthy();
  });

  it("says not found for another organization's app", async () => {
    reply("GetApp", { status: 404, body: { code: "not_found", message: "not found" } });
    renderWithClient(<AppDetail orgId="o1" appId="zz" />);
    expect(await screen.findByRole("heading", { name: "App not found" })).toBeTruthy();
  });
});

describe("Releases and runtimes tabs", () => {
  it("lists releases and their runtimes", async () => {
    reply("GetApp", ok({ app }));
    reply("ListReleases", ok({
      releases: [{ id: "r1", platform: "PLATFORM_ANDROID", version: "1.4.0", build: "42", runtimeId: "rt1", fingerprint: fp("a"), registeredByToken: true, createTime: "2026-12-24T10:00:00Z" }],
    }));
    reply("ListRuntimes", ok({
      runtimes: [{ id: "rt1", platform: "PLATFORM_ANDROID", fingerprint: fp("a"), frameworkVersion: "0.89.1", engineVersion: "260318099.0.9", buildVariant: "release", releaseCount: 1 }],
    }));
    renderWithClient(
      <>
        <ReleaseHistory orgId="o1" appId="a1" />
        <RuntimeList orgId="o1" appId="a1" />
      </>,
    );
    const releases = screen.getByRole("region", { name: "Releases" });
    const table = await within(releases).findByRole("table");
    expect(within(table).getByText("1.4.0")).toBeTruthy();
    expect(within(table).getByText(/· CLI/)).toBeTruthy();
    expect(await screen.findByText(/React Native 0\.89\.1 · Hermes 260318099\.0\.9 · release/)).toBeTruthy();
    expect(screen.getByText("1 release", { exact: false })).toBeTruthy();
  });

  it("guides a new app to register a release, with its slug", async () => {
    reply("GetApp", ok({ app }));
    reply("ListReleases", ok({}));
    renderWithClient(<ReleaseHistory orgId="o1" appId="a1" />);
    expect(await screen.findByText("No releases yet.")).toBeTruthy();
    expect(await screen.findByText(/patchpilot init --app shop/)).toBeTruthy();
  });
});
