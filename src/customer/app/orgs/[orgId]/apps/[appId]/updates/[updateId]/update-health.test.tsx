import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { UpdateHealth } from "./update-health";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const day = (started: number, healthy: number, rolledBack: number) => ({
  day: "2026-12-25", platform: "PLATFORM_ANDROID", downloaded: started, downloadFailed: 1, started, healthy, rolledBack,
});

describe("UpdateHealth", () => {
  it("hides rates below the minimum sample and says how far it is", async () => {
    reply("GetUpdateHealth", ok({ points: [day(2, 1, 1)], minSample: 500 }));
    renderWithClient(<UpdateHealth orgId="o1" appId="a1" updateId="u1" />);
    expect(await screen.findByText(/Not enough data for rates yet: 2 of 500/)).toBeTruthy();
    expect(screen.queryByText(/of started\)/)).toBeNull();
    expect(screen.getByText(/1 failed-download report/)).toBeTruthy();
  });

  it("shows rates once enough installations started", async () => {
    reply("GetUpdateHealth", ok({ points: [day(400, 380, 10), day(200, 190, 5)], minSample: 500 }));
    renderWithClient(<UpdateHealth orgId="o1" appId="a1" updateId="u1" />);
    expect(await screen.findByText("(95% of started)")).toBeTruthy();
    expect(screen.getByText("(2.5% of started)")).toBeTruthy();
  });

  it("says when no device reported the update", async () => {
    reply("GetUpdateHealth", ok({ minSample: 500 }));
    renderWithClient(<UpdateHealth orgId="o1" appId="a1" updateId="u1" />);
    expect(await screen.findByText("No device has reported this update yet.")).toBeTruthy();
  });
});
