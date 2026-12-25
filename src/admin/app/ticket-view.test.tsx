import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "./session-gate";
import { bodies, choose, ok, renderWithClient, reply, resetApi } from "./test-utils";
import { TicketView } from "./ticket-view";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

const t = "2026-12-25T10:00:00Z";
const thread = {
  ticket: { id: "t1", organizationId: "o1", organizationName: "Acme", number: 12, subject: "Rollout stuck", status: "waiting_on_support", createdByName: "Dev" },
  messages: [
    {
      id: "m1", authorType: "customer", authorName: "Dev", body: "It paused at 10%.", createTime: t,
      attachments: [
        { id: "a1", fileName: "shot.png", sizeBytes: "2048", state: "ready" },
        { id: "a2", fileName: "fake.png", sizeBytes: "10", state: "rejected", rejectReason: "the file's contents are not image/png" },
      ],
    },
  ],
  accessRequests: [],
};

const assign = vi.fn();
beforeEach(() => {
  resetApi();
  assign.mockReset();
  vi.stubGlobal("location", { ...window.location, assign });
  reply("GetMe", ok({ identityId: "s1", email: "sam@patchpilot.test", displayName: "Sam", roles: ["STAFF_ROLE_SUPPORT"] }));
  reply("ListTickets", ok({ tickets: [], assignees: [{ id: "s1", name: "Sam" }, { id: "s2", name: "Kim" }] }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function render() {
  renderWithClient(
    <SessionGate returnTo="/tickets/t1">
      <TicketView ticketId="t1" />
    </SessionGate>,
  );
}

describe("TicketView", () => {
  it("shows the thread and downloads only checked files", async () => {
    reply("GetTicket", ok(thread));
    reply("GetAttachmentLink", ok({ url: "https://storage.test/get" }));
    render();
    expect(await screen.findByText("It paused at 10%.")).toBeTruthy();
    expect(screen.getByText("Rejected: the file's contents are not image/png")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /Download/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Download shot.png" }));
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith("https://storage.test/get"));
    expect(bodies.GetAttachmentLink?.[0]).toEqual({ ticketId: "t1", attachmentId: "a1" });
  });

  it("replies, sets the status, assigns and asks for access", async () => {
    reply("GetTicket", ok(thread));
    reply("ReplyTicket", ok({ messageId: "m2" }));
    reply("SetTicketStatus", ok({}));
    reply("AssignTicket", ok({}));
    reply("RequestTicketAccess", ok({ grant: { id: "g1", status: "requested" } }));
    render();
    fireEvent.change(await screen.findByLabelText("Your reply"), { target: { value: "Looking now." } });
    fireEvent.click(screen.getByRole("button", { name: "Send reply" }));
    await vi.waitFor(() => expect(bodies.ReplyTicket?.[0]).toEqual({ ticketId: "t1", body: "Looking now." }));
    await choose(screen.getByRole("combobox", { name: "Status" }), "Resolved");
    await vi.waitFor(() => expect(bodies.SetTicketStatus?.[0]).toEqual({ ticketId: "t1", status: "resolved" }));
    await choose(screen.getByRole("combobox", { name: "Assignee" }), "Kim");
    await vi.waitFor(() => expect(bodies.AssignTicket?.[0]).toEqual({ ticketId: "t1", assigneeId: "s2" }));
    fireEvent.click(screen.getByRole("button", { name: "Request access" }));
    await vi.waitFor(() => expect(bodies.RequestTicketAccess?.[0]).toEqual({ ticketId: "t1" }));
  });

  it("says when access was already asked for", async () => {
    reply("GetTicket", ok({ ...thread, accessRequests: [{ id: "g1", status: "requested" }] }));
    render();
    expect(await screen.findByText(/Access waiting for the owner/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Request access" })).toBeNull();
  });

  it("refuses staff without the support role", async () => {
    reply("GetMe", ok({ identityId: "s3", email: "ops@patchpilot.test", displayName: "Olu", roles: ["STAFF_ROLE_OPERATIONS"] }));
    render();
    expect(await screen.findByText("Support staff only.")).toBeTruthy();
    expect(bodies.GetTicket).toBeUndefined();
  });
});
