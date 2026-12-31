import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LogsPage } from "./logs-page";
import { SessionGate } from "./session-gate";
import { bodies, calls, choose, ok, renderWithClient, reply, resetApi } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function render(roles: string[], initialRequestId = "", ...pages: ReturnType<typeof ok>[]) {
  reply("GetMe", ok({ identityId: "s1", email: "o@patchpilot.test", displayName: "Olu", roles }));
  if (pages.length) reply("SearchRequests", ...pages);
  else reply("SearchRequests", ok({ requests: [{ id: "7", occurTime: "2026-12-25T10:00:00Z", service: "customer-api", requestId: "abc", method: "POST", path: "/customer.v1.ApiTokens/CreateApiToken", status: 500, durationMs: 12 }] }));
  renderWithClient(
    <SessionGate returnTo="/logs">
      <LogsPage initialRequestId={initialRequestId} />
    </SessionGate>,
  );
}

describe("LogsPage", () => {
  it("searches with the chosen filters and links each request", async () => {
    render(["STAFF_ROLE_OPERATIONS"], "abc");
    expect((await screen.findByRole("link", { name: /CreateApiToken/ })).getAttribute("href")).toBe("/logs/7");
    expect(bodies.SearchRequests?.[0]).toMatchObject({ requestId: "abc" });
    await choose(screen.getByRole("combobox", { name: "Status" }), "Server errors (5xx)");
    await choose(screen.getByRole("combobox", { name: "Service" }), "admin-api");
    await vi.waitFor(() => expect(bodies.SearchRequests?.at(-1)).toMatchObject({ service: "admin-api", minStatus: 500, maxStatus: 599 }));
  });

  it("pages by the last request's ID and searches a typed path once typing stops", async () => {
    const row = (id: number) => ({ id: String(id), occurTime: "2026-12-25T10:00:00Z", service: "customer-api", requestId: `r${id}`, method: "GET", path: `/p/${id}`, status: 200, durationMs: 1 });
    render(["STAFF_ROLE_OPERATIONS"], "", ok({ requests: Array.from({ length: 100 }, (_, i) => row(200 - i)) }), ok({ requests: [row(50)] }));
    fireEvent.click(await screen.findByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Page 2")).toBeTruthy();
    expect(bodies.SearchRequests?.at(-1)).toMatchObject({ beforeId: "101", pageSize: 100 });
    const box = screen.getByLabelText("Path contains");
    fireEvent.change(box, { target: { value: "/c" } });
    fireEvent.change(box, { target: { value: "/customer" } });
    await vi.waitFor(() => expect(bodies.SearchRequests?.at(-1)).toMatchObject({ pathContains: "/customer" }));
    expect(bodies.SearchRequests?.some((b) => (b as { pathContains?: string }).pathContains === "/c")).toBe(false);
    expect(bodies.SearchRequests?.at(-1)).not.toHaveProperty("beforeId");
  });

  it("keeps billing staff out without searching", async () => {
    render(["STAFF_ROLE_BILLING"]);
    expect(await screen.findByText("Security and operations staff only.")).toBeTruthy();
    expect(calls).not.toContain("SearchRequests");
  });
});
