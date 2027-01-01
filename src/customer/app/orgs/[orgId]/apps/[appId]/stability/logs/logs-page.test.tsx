import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, choose, ok, refused, renderWithClient, reply, resetApi, unavailable } from "../../../../../../test-utils";
import { LogsPage, logStateFromUrl } from "./logs-page";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  window.history.replaceState(null, "", "/orgs/o1/apps/a1/stability/logs");
});
afterEach(cleanup);

const log = (id: string, body: string) => ({
  id,
  time: "2027-01-01T06:00:00Z",
  severity: "info",
  body,
  sessionId: "0194a000-0000-7000-8000-000000000001",
  installation: "00ab00ab00ab00ab",
  platform: "android",
  appVersion: "4.2.0",
  appBuild: "412",
  attributes: {},
  device: {},
});

describe("LogsPage", () => {
  it("lists today's logs, searches, narrows to a session and keeps it in the URL", async () => {
    reply("ListLogs", ok({ logs: [log("l1", "app started")], nextPageToken: "p2" }));
    renderWithClient(<LogsPage orgId="o1" appId="a1" />);
    expect(await screen.findByRole("button", { name: /app started/ })).toBeTruthy();
    expect(bodies.ListLogs?.[0]).toEqual({ organizationId: "o1", appId: "a1", days: 1, pageSize: 50 });
    expect(screen.getByRole("link", { name: "Logs" }).getAttribute("aria-current")).toBe("page");
    const box = screen.getByRole("combobox", { name: "Search logs" });
    fireEvent.change(box, { target: { value: "sev" } });
    fireEvent.keyDown(box, { key: "ArrowDown" });
    fireEvent.keyDown(box, { key: "Enter" });
    fireEvent.change(box, { target: { value: "severity:er" } });
    fireEvent.keyDown(box, { key: "ArrowDown" });
    fireEvent.keyDown(box, { key: "Enter" });
    await choose(screen.getByRole("combobox", { name: "Period" }), "Last 7 days");
    await waitFor(() => expect(bodies.ListLogs?.at(-1)).toMatchObject({ days: 7, query: "severity:error" }));
    expect(window.location.search).toBe("?q=severity%3Aerror&days=7");
    fireEvent.click(screen.getByRole("button", { name: /app started/ }));
    fireEvent.click(screen.getByRole("button", { name: "0194a000-0000-7000-8000-000000000001" }));
    await waitFor(() => expect(bodies.ListLogs?.at(-1)).toMatchObject({ query: "session:0194a000-0000-7000-8000-000000000001" }));
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    await waitFor(() => expect(bodies.ListLogs?.at(-1)).toMatchObject({ pageToken: "p2" }));
  });

  it("asks again every five seconds while Live is on", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    reply("ListLogs", ok({ logs: [log("l1", "one")] }));
    renderWithClient(<LogsPage orgId="o1" appId="a1" />);
    await screen.findByRole("button", { name: /one/ });
    fireEvent.click(screen.getByRole("checkbox", { name: "Live" }));
    const before = bodies.ListLogs?.length ?? 0;
    await vi.advanceTimersByTimeAsync(5100);
    await waitFor(() => expect(bodies.ListLogs?.length).toBeGreaterThan(before));
    vi.useRealTimers();
  });

  it("says why a search was refused, what's empty, and when loading failed", async () => {
    window.history.replaceState(null, "", "/orgs/o1/apps/a1/stability/logs?q=severity:fatal");
    reply("ListLogs", refused("invalid_argument", "invalid argument: in severity:fatal, use debug, info, warning or error"));
    renderWithClient(<LogsPage orgId="o1" appId="a1" />);
    expect((await screen.findByRole("alert")).textContent).toBe("In severity:fatal, use debug, info, warning or error");
    cleanup();
    window.history.replaceState(null, "", "/orgs/o1/apps/a1/stability/logs");
    reply("ListLogs", ok({ logs: [] }));
    renderWithClient(<LogsPage orgId="o1" appId="a1" />);
    expect(await screen.findByText("No logs in this period.")).toBeTruthy();
    cleanup();
    reply("ListLogs", unavailable);
    renderWithClient(<LogsPage orgId="o1" appId="a1" />);
    expect(await screen.findByText("We couldn't load the logs.")).toBeTruthy();
  });

  it("reads its state from the URL, refusing unknown periods", () => {
    expect(logStateFromUrl("?q=level%3Aerror&days=30")).toEqual({ query: "level:error", days: 30 });
    expect(logStateFromUrl("?days=3")).toEqual({ query: "", days: 1 });
  });
});
