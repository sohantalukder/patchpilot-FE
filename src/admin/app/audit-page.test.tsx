import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AuditPage } from "./audit-page";
import { SessionGate } from "./session-gate";
import { calls, ok, renderWithClient, reply, resetApi } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function render(roles: string[]) {
  reply("GetMe", ok({ identityId: "s1", email: "a@patchpilot.test", displayName: "Ada", roles }));
  reply("ListStaffAudit", ok({ events: [
    { id: "e1", occurTime: "2026-12-25T11:00:00Z", actorName: "Sam", action: "support.request", outcome: "success", targetType: "organization", targetId: "o1" },
    { id: "e2", occurTime: "2026-12-25T10:00:00Z", actorName: "Bill", action: "incident.hold", outcome: "denied" },
  ] }));
  renderWithClient(
    <SessionGate returnTo="/audit">
      <AuditPage />
    </SessionGate>,
  );
}

describe("AuditPage", () => {
  it("shows staff admins every action and refusal by name", async () => {
    render(["STAFF_ROLE_STAFF_ADMIN"]);
    expect(await screen.findByText("support.request")).toBeTruthy();
    expect(screen.getByText("Sam")).toBeTruthy();
    expect(screen.getByText("denied")).toBeTruthy();
    expect(screen.getByText("organization o1")).toBeTruthy();
  });

  it("keeps support staff out without loading the log", async () => {
    render(["STAFF_ROLE_SUPPORT"]);
    expect(await screen.findByText("Staff admins and security only.")).toBeTruthy();
    expect(calls).not.toContain("ListStaffAudit");
  });
});
