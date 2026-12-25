import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../test-utils";
import { TicketThread } from "./ticket-thread";

vi.mock("../../../../api", async () => ({ api: (await import("../../../../test-utils")).testApi }));

const t = "2026-12-25T10:00:00Z";
const ticket = {
  summary: { number: 12, subject: "Rollout stuck", status: "waiting_on_customer", createdByName: "Dev" },
  messages: [
    {
      id: "m1", authorType: "customer", authorName: "Dev", body: "It paused at 10%.", createTime: t, mine: true,
      attachments: [
        { id: "a1", fileName: "shot.png", sizeBytes: "2048", state: "ready" },
        { id: "a2", fileName: "fake.png", sizeBytes: "10", state: "rejected", rejectReason: "the file's contents are not image/png" },
        { id: "a3", fileName: "app.log", sizeBytes: "10", state: "pending" },
      ],
    },
    { id: "m2", authorType: "staff", authorName: "Sam", body: "Looking now.", createTime: t, attachments: [] },
  ],
  accessRequests: [{ id: "g1", staffName: "Sam", purpose: "Ticket #12: Rollout stuck", status: "requested", requestTime: t }],
};

const assign = vi.fn();
beforeEach(() => {
  resetApi();
  assign.mockReset();
  vi.stubGlobal("location", { ...window.location, assign, pathname: "/orgs/o1/support/12" });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("TicketThread", () => {
  it("shows the thread with support marked, each file's state and a download for checked files", async () => {
    reply("GetTicket", ok({ ticket }));
    reply("GetAttachmentLink", ok({ url: "https://storage.test/get" }));
    renderWithClient(<TicketThread orgId="o1" number={12} isOwner={false} />);
    const messages = await screen.findByRole("list", { name: "Messages" });
    expect(within(messages).getByText("PatchPilot support")).toBeTruthy();
    expect(screen.getByText("Checking…")).toBeTruthy();
    expect(screen.getByText("Not attached: the file's contents are not image/png")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /Download/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Download shot.png" }));
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith("https://storage.test/get"));
    expect(bodies.GetAttachmentLink?.[0]).toEqual({ organizationId: "o1", number: 12, attachmentId: "a1" });
  });

  it("lets an owner allow support's access request inline", async () => {
    reply("GetTicket", ok({ ticket }));
    reply("ApproveGrant", ok({}));
    renderWithClient(<TicketThread orgId="o1" number={12} isOwner />);
    expect(await screen.findByText("Ticket #12: Rollout stuck")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Allow access" }));
    await vi.waitFor(() => expect(bodies.ApproveGrant?.[0]).toEqual({ organizationId: "o1", grantId: "g1", hours: 4 }));
  });

  it("tells other members the request waits for an owner", async () => {
    reply("GetTicket", ok({ ticket }));
    renderWithClient(<TicketThread orgId="o1" number={12} isOwner={false} />);
    expect(await screen.findByText("Waiting for an owner to allow or decline.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Allow access" })).toBeNull();
  });

  it("sends a reply and resolves", async () => {
    reply("GetTicket", ok({ ticket }));
    reply("ReplyTicket", ok({ messageId: "m3" }));
    reply("ResolveTicket", ok({}));
    renderWithClient(<TicketThread orgId="o1" number={12} isOwner={false} />);
    fireEvent.change(await screen.findByLabelText("Your reply"), { target: { value: "Still paused." } });
    fireEvent.click(screen.getByRole("button", { name: "Send reply" }));
    await vi.waitFor(() => expect(bodies.ReplyTicket?.[0]).toEqual({ organizationId: "o1", number: 12, body: "Still paused." }));
    fireEvent.click(screen.getByRole("button", { name: "Mark resolved" }));
    await vi.waitFor(() => expect(bodies.ResolveTicket?.[0]).toEqual({ organizationId: "o1", number: 12 }));
  });

  it("says when the ticket isn't there", async () => {
    reply("GetTicket", { status: 404, body: { code: "not_found", message: "not found" } });
    renderWithClient(<TicketThread orgId="o1" number={99} isOwner={false} />);
    expect(await screen.findByText("Ticket #99 not found.")).toBeTruthy();
  });
});
