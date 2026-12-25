import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "./session-gate";
import { StaffHome } from "./staff-home";
import { calls, ok, renderWithClient, reply, resetApi } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const today = new Date().toISOString().slice(0, 10);
const me = (role: string) => ({ identityId: "s1", email: "ops@patchpilot.test", displayName: "Ops", roles: [role] });

function renderHome() {
  renderWithClient(
    <SessionGate returnTo="/">
      <StaffHome />
    </SessionGate>,
  );
}

describe("PlatformUsage", () => {
  it("shows platform totals to operations staff", async () => {
    reply("GetMe", ok(me("STAFF_ROLE_OPERATIONS")));
    reply("GetPlatformUsage", ok({ days: [{ day: today, activeInstallations: "1234", apps: 3, organizations: 2, computeTime: "2026-12-25T10:00:00Z" }] }));
    renderHome();
    expect(await screen.findByRole("region", { name: "Platform usage" })).toBeTruthy();
    expect(await screen.findByText("1,234 installations")).toBeTruthy();
    expect(screen.getByText("Reporting organizations")).toBeTruthy();
  });

  it("isn't asked for by support staff", async () => {
    reply("GetMe", ok(me("STAFF_ROLE_SUPPORT")));
    renderHome();
    expect(await screen.findByText("Overview")).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Platform usage" })).toBeNull();
    expect(calls).not.toContain("GetPlatformUsage");
  });
});
