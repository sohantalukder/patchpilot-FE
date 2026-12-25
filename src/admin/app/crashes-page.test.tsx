import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CrashesPage } from "./crashes-page";
import { SessionGate } from "./session-gate";
import { ok, renderWithClient, reply, resetApi } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("CrashesPage", () => {
  it("groups crashes and shows a group's stacks on demand", async () => {
    reply("GetMe", ok({ identityId: "s1", email: "s@patchpilot.test", displayName: "Sia", roles: ["STAFF_ROLE_SECURITY"] }));
    reply("ListCrashGroups", ok({ groups: [{ fingerprint: "0123456789abcdef", occurrences: "4", service: "customer-web", source: "browser", message: "TypeError: x is undefined", lastSeen: "2026-12-25T10:00:00Z", firstSeen: "2026-12-24T10:00:00Z" }] }));
    reply("ListCrashes", ok({ crashes: [{ id: "1", stack: "at Billing (billing.js:10:3)", url: "/orgs/o1/billing", requestId: "abc", occurTime: "2026-12-25T10:00:00Z" }] }));
    renderWithClient(
      <SessionGate returnTo="/crashes">
        <CrashesPage />
      </SessionGate>,
    );
    expect(await screen.findByText("TypeError: x is undefined")).toBeTruthy();
    expect(screen.getByText("4×")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show stacks" }));
    expect(await screen.findByText("at Billing (billing.js:10:3)")).toBeTruthy();
    expect(screen.getByRole("link", { name: "request abc" }).getAttribute("href")).toBe("/logs?request=abc");
  });
});
