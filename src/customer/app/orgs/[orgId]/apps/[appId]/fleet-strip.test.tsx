import { cleanup, screen } from "@testing-library/react";
import { Framework, type App } from "@patchpilot/api/customer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../test-utils";
import { FleetStrip } from "./fleet-strip";

vi.mock("../../../../api", async () => ({ api: (await import("../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const today = new Date().toISOString().slice(0, 10);

function show(framework: Framework) {
  reply("GetAppUsage", ok({ points: [{ day: today, platform: "PLATFORM_ANDROID", installations: 3 }], retainedDays: 30 }));
  reply("GetUsage", ok({ byApp: [] }));
  renderWithClient(<FleetStrip orgId="o1" app={{ id: "a1", name: "Shop", framework, platforms: [] } as unknown as App} deployments={[]} />);
}

describe("FleetStrip", () => {
  it("shows coverage and billed activations for React Native apps", async () => {
    show(Framework.REACT_NATIVE);
    expect(await screen.findByText("Active installations")).toBeTruthy();
    expect(screen.getByText("Update coverage")).toBeTruthy();
    expect(screen.getByText("Activations this month")).toBeTruthy();
  });

  it("leaves code-update figures out for data apps", async () => {
    show(Framework.FLUTTER);
    expect(await screen.findByText("Active installations")).toBeTruthy();
    expect(screen.queryByText("Update coverage")).toBeNull();
    expect(screen.queryByText("Activations this month")).toBeNull();
  });
});
