import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { AppInsights } from "./app-insights";
import { todayOf } from "./insights-rules";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const today = todayOf();

function show(points: unknown[], delivery: unknown[] = [], retainedDays = 30) {
  reply("ListPlans", ok({ plans: [{ name: "Pro", retentionDays: 90, priceCents: 2900, purchasable: true }, { name: "Business", retentionDays: 365, priceCents: 9900, purchasable: true }] }));
  reply("ListUpdates", ok({ updates: [{ id: "u1", number: 4 }] }));
  reply("GetAppUsage", ok({ points, retainedDays }));
  reply("GetAppInsights", ok({ delivery, runtimes: [{ id: "r1", platform: "PLATFORM_ANDROID", frameworkVersion: "0.79.2", versions: ["4.2.0"] }], runtimePoints: [{ day: today, runtimeId: "r1", installations: 12 }], reach: [{ day: today, active7d: 40, active28d: 90, newInstallations: 5 }], hours: [{ day: today, hour: 9, sessions: 12 }], dimensions: [{ day: today, platform: "PLATFORM_ANDROID", dimension: "os", value: "15", installations: 8 }], errors: [{ day: today, platform: "PLATFORM_ANDROID", kind: "download_failed", error: "storage", installations: 2 }], retainedDays: 30 }));
  renderWithClient(<AppInsights orgId="o1" appId="a1" />);
}

describe("AppInsights", () => {
  it("shows a data app its installs and devices, without the code-update sections", async () => {
    reply("GetApp", ok({ app: { id: "a1", name: "Notes", framework: "FRAMEWORK_FLUTTER", platforms: [] } }));
    reply("GetAppInsights", ok({ reach: [{ day: today, active7d: 2, active28d: 2, newInstallations: 2 }], dimensions: [{ day: today, platform: "PLATFORM_IOS", dimension: "app_version", value: "0.1.0", installations: 1 }], retainedDays: 30 }));
    show([{ day: today, platform: "PLATFORM_IOS", updateId: "", installations: 1 }]);
    expect(await screen.findByText("Weekly active")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Active installations" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Delivery" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Adoption" })).toBeNull();
  });

  it("shows the figures, locks ranges the plan doesn't keep, and splits by platform", async () => {
    show(
      [
        { day: today, platform: "PLATFORM_ANDROID", updateId: "u1", installations: 8 },
        { day: today, platform: "PLATFORM_IOS", updateId: "", installations: 4 },
      ],
      [{ day: today, platform: "PLATFORM_ANDROID", downloaded: 30, downloadFailed: 2, started: 25, healthy: 24, rolledBack: 1 }],
    );
    expect(await screen.findByText("Weekly active")).toBeTruthy();
    const figure = (name: string) => within(screen.getByText(name).parentElement!);
    expect(figure("Weekly active").getByText("40")).toBeTruthy();
    expect(figure("Monthly active").getByText("90")).toBeTruthy();
    expect(figure("Daily active").getByText("0")).toBeTruthy();
    expect(figure("Daily active").getByText(/12 so far today/)).toBeTruthy();
    expect(screen.getByText("6.3%")).toBeTruthy();
    expect(screen.getByText("4%")).toBeTruthy();
    const ninety = screen.getByRole("button", { name: /90 days/ });
    expect(ninety.hasAttribute("disabled")).toBe(true);
    expect(ninety.textContent).toContain("Pro");
    expect(screen.getByRole("button", { name: /12 months/ }).textContent).toContain("Business");
    expect(within(screen.getByRole("list", { name: "Installations per reason over the range" })).getByText("Storage full")).toBeTruthy();
    expect(screen.getByRole("list", { name: /Installations per update on/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "OS version" }));
    expect(within(screen.getByRole("list", { name: /Installations per OS version on/ })).getByText("Android 15")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Native build" }));
    expect(within(screen.getByRole("list", { name: /Installations per native build on/ })).getByText("Android · 4.2.0 · React Native 0.79.2")).toBeTruthy();
    expect(screen.getByRole("img", { name: "App starts by weekday and hour" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "By platform" }));
    expect(screen.getByRole("img", { name: "Daily active installations per day, by platform" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "By update" }));
    expect(screen.getAllByText("Update #4").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Monthly" }));
    expect(screen.getByRole("img", { name: "Monthly active installations per day" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "By platform" }).hasAttribute("disabled")).toBe(true);
  });

  it("opens on the longest range a short plan keeps", async () => {
    show([{ day: today, platform: "PLATFORM_ANDROID", updateId: "", installations: 3 }], [], 7);
    expect((await screen.findByRole("button", { name: "7 days" })).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: /30 days/ }).hasAttribute("disabled")).toBe(true);
  });

  it("explains how to start when no device has reported", async () => {
    show([]);
    expect(await screen.findByText("No device reports yet.")).toBeTruthy();
  });
});
