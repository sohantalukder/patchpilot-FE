import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { calls, ok, renderWithClient, reply, resetApi } from "../../../../test-utils";
import { AppDetail } from "./app-detail";
import { ReleaseHistory } from "./release-history";
import { RuntimeList } from "./runtime-list";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => undefined }) }));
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
  it("shows numbers, what is live with a way to manage it, and releases with their latest update", async () => {
    const today = new Date().toISOString().slice(0, 10);
    const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString().slice(0, 10);
    reply("GetApp", ok({ app }));
    reply("ListUpdates", ok({ updates: [{ id: "u1234567890abcdef", number: 3, platform: "PLATFORM_ANDROID", runtimeId: "rt1", status: "UPDATE_STATUS_SIGNED" }] }));
    reply("ListReleases", ok({ releases: [{ id: "r1", platform: "PLATFORM_ANDROID", version: "1.4.0", build: "42", runtimeId: "rt1" }] }));
    reply("ListDeployments", ok({
      deployments: [{ id: "d1", updateId: "u1234567890abcdef", channel: "production", platform: "PLATFORM_ANDROID", state: "DEPLOYMENT_STATE_ACTIVE", currentBasisPoints: 1000, maxBasisPoints: 5000 }],
    }));
    reply("GetAppUsage", ok({ points: [
      { day: weekAgo, platform: "PLATFORM_ANDROID", updateId: "", installations: 40 },
      { day: today, platform: "PLATFORM_ANDROID", updateId: "u1234567890abcdef", installations: 20 },
      { day: today, platform: "PLATFORM_IOS", updateId: "", installations: 30 },
    ] }));
    reply("GetUsage", ok({ byApp: [{ appId: "a1", activations: "1200" }] }));
    renderWithClient(<AppDetail orgId="o1" appId="a1" />);
    expect(await screen.findByRole("heading", { level: 1, name: "Shop" })).toBeTruthy();
    expect(await screen.findByText("50", { selector: "span.text-2xl" })).toBeTruthy();
    expect(screen.getByText(/↑ 25%/)).toBeTruthy();
    expect(screen.getByText("40%", { selector: "span.text-2xl" })).toBeTruthy(); // coverage: 20 of 50 on the live update
    expect(await screen.findByText("1.2K")).toBeTruthy();
    const channels = screen.getByRole("list", { name: "Channels" });
    expect(within(channels).getByRole("link", { name: "Manage production Android" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/deployments/d1");
    expect(within(channels).getByText("10% of devices")).toBeTruthy();
    expect(within(channels).getByRole("button", { name: "Pause production Android" })).toBeTruthy();
    expect(within(channels).getByLabelText("Protected")).toBeTruthy();
    expect(within(channels).getByText(/Store build only/)).toBeTruthy(); // staging has nothing live
    const releases = screen.getByRole("region", { name: "Releases" });
    expect((await within(releases).findByRole("link", { name: "Update #3" })).getAttribute("href")).toBe("/orgs/o1/apps/a1/updates/u1234567890abcdef");
  });

  it("offers owners edit and delete in the header menu, and admins only edit", async () => {
    for (const [role, deletes] of [["ROLE_OWNER", true], ["ROLE_ADMIN", false]] as const) {
      resetApi();
      reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Acme", myRole: role }] }));
      reply("GetApp", ok({ app }));
      reply("ListUpdates", ok({}));
      reply("ListReleases", ok({}));
      reply("GetAppUsage", ok({}));
      reply("GetUsage", ok({}));
      reply("ListDeployments", ok({}));
      renderWithClient(<AppDetail orgId="o1" appId="a1" />);
      fireEvent.pointerDown(await screen.findByRole("button", { name: "Actions for Shop" }), { button: 0, ctrlKey: false, pointerType: "mouse" });
      expect((await screen.findByRole("menuitem", { name: "Deploy an update" })).getAttribute("href")).toBe("/orgs/o1/apps/a1/updates");
      expect(screen.getByRole("menuitem", { name: "Edit" })).toBeTruthy();
      expect(screen.queryByRole("menuitem", { name: "View" })).toBeNull();
      expect(!!screen.queryByRole("menuitem", { name: "Delete" })).toBe(deletes);
      cleanup();
    }
  });

  it("lets an owner turn a channel's approval off, and hides the switch from others", async () => {
    for (const [role, sees] of [["ROLE_OWNER", true], ["ROLE_ADMIN", false]] as const) {
      resetApi();
      reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Acme", myRole: role }] }));
      reply("GetApp", ok({ app }));
      reply("ListUpdates", ok({}));
      reply("ListReleases", ok({}));
      reply("GetAppUsage", ok({}));
      reply("GetUsage", ok({}));
      reply("ListDeployments", ok({}));
      reply("SetChannelApproval", ok({ app }));
      renderWithClient(<AppDetail orgId="o1" appId="a1" />);
      await screen.findByRole("list", { name: "Channels" });
      if (!sees) {
        await screen.findAllByText(/Store build only/);
        expect(screen.queryByRole("switch", { name: /Require approval/ })).toBeNull();
        continue;
      }
      const toggle = await screen.findByRole("switch", { name: "Require approval for production" });
      expect(toggle.getAttribute("aria-checked")).toBe("true");
      fireEvent.click(toggle);
      expect(await screen.findByRole("dialog", { name: "Turn off approval for production?" })).toBeTruthy();
      expect(calls).not.toContain("SetChannelApproval");
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
      await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(calls).not.toContain("SetChannelApproval");
      fireEvent.click(toggle);
      fireEvent.click(await screen.findByRole("button", { name: "Turn off approval" }));
      await vi.waitFor(() => expect(calls).toContain("SetChannelApproval"));
      cleanup();
    }
  });

  it("pauses a live channel from the overview", async () => {
    reply("GetApp", ok({ app }));
    reply("ListUpdates", ok({}));
    reply("ListReleases", ok({}));
    reply("GetAppUsage", ok({}));
    reply("GetUsage", ok({}));
    reply("ListDeployments", ok({ deployments: [{ id: "d1", updateId: "u1", channel: "staging", platform: "PLATFORM_ANDROID", state: "DEPLOYMENT_STATE_ACTIVE", currentBasisPoints: 10000 }] }));
    reply("PauseDeployment", ok({}));
    renderWithClient(<AppDetail orgId="o1" appId="a1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Pause staging Android" }));
    await vi.waitFor(() => expect(calls).toContain("PauseDeployment"));
  });

  it("says why there are no numbers and nothing live", async () => {
    reply("GetApp", ok({ app }));
    reply("ListUpdates", ok({}));
    reply("ListReleases", ok({}));
    reply("ListDeployments", ok({}));
    reply("GetAppUsage", ok({}));
    reply("GetUsage", ok({}));
    renderWithClient(<AppDetail orgId="o1" appId="a1" />);
    expect(await screen.findByText("No device reports yet.")).toBeTruthy();
    expect(screen.getByText(/--telemetry/)).toBeTruthy();
    expect((await screen.findAllByText(/Store build only/)).length).toBe(2);
    expect(await screen.findByText("No store releases yet.")).toBeTruthy();
    expect(screen.getByText("No deployments yet.")).toBeTruthy();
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
