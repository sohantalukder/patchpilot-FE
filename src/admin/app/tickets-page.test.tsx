import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "./session-gate";
import { choose, bodies, ok, renderWithClient, reply, resetApi } from "./test-utils";
import { TicketsPage } from "./tickets-page";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const row = { id: "t1", organizationId: "o1", organizationName: "Acme", number: 12, subject: "Rollout stuck", status: "waiting_on_support", createdByName: "Dev", updateTime: "2026-12-25T10:00:00Z" };

function render(roles: string[]) {
  reply("GetMe", ok({ identityId: "s1", email: "sam@patchpilot.test", displayName: "Sam", roles }));
  renderWithClient(
    <SessionGate returnTo="/tickets">
      <TicketsPage />
    </SessionGate>,
  );
}

describe("TicketsPage", () => {
  it("lists tickets across organizations by number and filters by status and assignee", async () => {
    reply("ListTickets", ok({ tickets: [row], assignees: [] }));
    render(["STAFF_ROLE_SUPPORT"]);
    const link = await screen.findByRole("link", { name: /Rollout stuck/ });
    expect(link.getAttribute("href")).toBe("/tickets/t1");
    expect(screen.getByText("Acme")).toBeTruthy();
    expect(screen.getByText("Waiting on us")).toBeTruthy();
    expect(screen.getByText("Nobody")).toBeTruthy();
    await choose(screen.getByRole("combobox", { name: "Assignee" }), "Assigned to me");
    await vi.waitFor(() => expect(bodies.ListTickets?.at(-1)).toEqual({ assignee: "me", pageSize: 50 }));
    await choose(screen.getByRole("combobox", { name: "Status" }), "Resolved");
    await vi.waitFor(() => expect(bodies.ListTickets?.at(-1)).toEqual({ status: "resolved", assignee: "me", pageSize: 50 }));
  });

  it("tells staff without the support role that tickets are not theirs", async () => {
    render(["STAFF_ROLE_OPERATIONS"]);
    expect(await screen.findByText("Support staff only.")).toBeTruthy();
    expect(bodies.ListTickets).toBeUndefined();
  });
});
