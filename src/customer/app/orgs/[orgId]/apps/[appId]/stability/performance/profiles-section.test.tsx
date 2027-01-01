import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { ProfilesSection } from "./profiles-section";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("ProfilesSection", () => {
  it("lists self time and profiles, and opens one as a flame graph", async () => {
    reply("GetProfiles", ok({
      profiles: [{ id: "p1", screen: "Checkout", durationMs: 590, appVersion: "4.2.0", appBuild: "412" }],
      functions: [{ function: "com.acme.Cart.bind", inApp: true, selfMs: 184 }, { function: "android.View.draw", selfMs: 92 }],
      totalMs: 590,
    }));
    reply("GetPerformanceProfile", ok({ frames: [{ function: "Main.run" }, { function: "com.acme.Cart.bind", inApp: true }], samples: [{ t: 0, stack: [1, 0] }, { t: 10, stack: [0] }] }));
    renderWithClient(<ProfilesSection orgId="o1" appId="a1" days={7} />);
    expect(await screen.findByText("com.acme.Cart.bind")).toBeTruthy();
    expect(screen.getByText("31%")).toBeTruthy();
    expect(bodies.GetProfiles?.[0]).toEqual({ organizationId: "o1", appId: "a1", days: 7 });
    fireEvent.click(screen.getByRole("button", { name: /Checkout/ }));
    await waitFor(() => expect(bodies.GetPerformanceProfile?.[0]).toEqual({ organizationId: "o1", appId: "a1", id: "p1" }));
    expect(await screen.findByRole("listitem", { name: "Main.run, 20 ms" })).toBeTruthy();
  });

  it("says how to turn profiling on when there are none", async () => {
    reply("GetProfiles", ok({ profiles: [], functions: [] }));
    renderWithClient(<ProfilesSection orgId="o1" appId="a1" days={7} />);
    expect(await screen.findByText(/No profiles in this period/)).toBeTruthy();
  });
});
