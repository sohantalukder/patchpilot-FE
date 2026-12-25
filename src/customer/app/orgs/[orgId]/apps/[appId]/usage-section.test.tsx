import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi, unavailable } from "../../../../test-utils";
import { UsageSection } from "./usage-section";

vi.mock("../../../../api", async () => ({ api: (await import("../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const today = new Date().toISOString().slice(0, 10);

describe("UsageSection", () => {
  it("shows the latest day's installations by platform and update, and asks for 30 days", async () => {
    reply("GetAppUsage", ok({
      points: [
        { day: today, platform: "PLATFORM_ANDROID", updateId: "u1234567890abcdef", installations: 6 },
        { day: today, platform: "PLATFORM_IOS", updateId: "", installations: 2 },
      ],
      computeTime: "2026-12-25T10:00:00Z",
    }));
    renderWithClient(<UsageSection orgId="o1" appId="a1" />);
    const usage = await screen.findByRole("region", { name: "Usage" });
    expect(await within(usage).findByText("8 installations")).toBeTruthy();
    expect(within(usage).getByText("75% of that day")).toBeTruthy();
    const running = within(usage).getByRole("list", { name: /Installations per update/ });
    expect(within(running).getByText("Built-in bundle")).toBeTruthy();
    expect(within(usage).getByRole("img", { name: /Active installations per day/ })).toBeTruthy();
    expect(within(usage).getByText(/Updated/)).toBeTruthy();
    expect(bodies.GetAppUsage?.[0]).toMatchObject({ organizationId: "o1", appId: "a1", days: 30 });
  });

  it("explains how to turn telemetry on when nothing was reported", async () => {
    reply("GetAppUsage", ok({}));
    renderWithClient(<UsageSection orgId="o1" appId="a1" />);
    expect(await screen.findByText("No device reports yet.")).toBeTruthy();
    expect(screen.getByText(/--telemetry/)).toBeTruthy();
  });

  it("offers a retry when usage can't load", async () => {
    reply("GetAppUsage", unavailable);
    renderWithClient(<UsageSection orgId="o1" appId="a1" />);
    expect(await screen.findByRole("button", { name: /try again/i })).toBeTruthy();
  });
});
