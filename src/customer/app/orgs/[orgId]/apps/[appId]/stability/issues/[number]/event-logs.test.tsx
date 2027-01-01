import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi, unavailable } from "../../../../../../../test-utils";
import { EventLogs } from "./event-logs";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("EventLogs", () => {
  it("shows the session's lines around the error and links to all of them", async () => {
    reply("ListEventLogs", ok({ logs: [{ id: "l1", time: "2027-01-01T06:00:00Z", severity: "error", body: "request timed out", sessionId: "s-1", installation: "x", attributes: {}, device: {} }] }));
    renderWithClient(<EventLogs orgId="o1" appId="a1" number={7} eventId="e1" />);
    expect(await screen.findByRole("button", { name: /request timed out/ })).toBeTruthy();
    expect(bodies.ListEventLogs?.[0]).toEqual({ organizationId: "o1", appId: "a1", number: 7, eventId: "e1" });
    expect(screen.getByText("1 around the error")).toBeTruthy();
    expect(screen.getByRole("link", { name: "All of this session's logs" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/logs?q=session%3As-1&days=7");
  });

  it("says when there are none, and when they couldn't load", async () => {
    reply("ListEventLogs", ok({ logs: [] }));
    renderWithClient(<EventLogs orgId="o1" appId="a1" number={7} eventId="e1" />);
    expect(await screen.findByText(/No log lines in this session/)).toBeTruthy();
    cleanup();
    reply("ListEventLogs", unavailable);
    renderWithClient(<EventLogs orgId="o1" appId="a1" number={7} eventId="e1" />);
    expect(await screen.findByText("We couldn't load the logs.")).toBeTruthy();
  });
});
