import type { IssueEvent } from "@patchpilot/api/customer";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { EventFacts } from "./event-facts";

afterEach(cleanup);

const event = {
  id: "e1",
  platform: "ios",
  installation: "0123456789abcdef",
  verified: true,
  handled: false,
  mechanism: "jsGlobal",
  appVersion: "2.4.1",
  appBuild: "118",
  updateId: "",
  channel: "production",
  sdk: "patchpilot-monitor 0.3.0",
  exceptions: [],
  rawTrace: "",
  steps: [{ type: "screen", text: "Opened <Cart>" }],
  device: { model: "iPhone15,2", osVersion: "18.1" },
  state: {},
  tags: { plan: "javascript:alert(1)" },
  flags: { newCheckout: "true" },
  dataRevision: "r12",
  launchCrash: true,
  userIdHash: "",
} as unknown as IssueEvent;

describe("EventFacts", () => {
  it("shows the steps, the code that ran and the device, linking the installation", () => {
    render(<EventFacts orgId="o1" appId="a1" event={event} />);
    expect(screen.getByText("Opened <Cart>")).toBeTruthy();
    expect(screen.getByText("Verified")).toBeTruthy();
    expect(screen.getByText("Crashed on launch")).toBeTruthy();
    expect(screen.getByText("r12")).toBeTruthy();
    expect(screen.getByText("iPhone15,2")).toBeTruthy();
    expect(screen.getByText("true")).toBeTruthy();
    expect(screen.getByRole("link", { name: "0123456789abcdef" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/installations/0123456789abcdef");
    expect(screen.getByText("javascript:alert(1)").closest("a")).toBeNull();
    expect(screen.queryByText("User ID hash")).toBeNull();
  });

  it("never links an installation that isn't a short ID", () => {
    render(<EventFacts orgId="o1" appId="a1" event={{ ...event, installation: "javascript:alert(1)", userIdHash: "ab".repeat(16) }} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("ab".repeat(16))).toBeTruthy();
  });
});
