import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ContactView } from "./contact-view";
import { SessionGate } from "./session-gate";
import { bodies, ok, renderWithClient, reply, resetApi } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

const t = "2026-12-28T10:00:00Z";
const request = {
  request: { id: "c1", email: "ada@example.com", name: "Ada", topic: "support", state: "answered", createTime: t, read: true },
  message: "I can't finish sign-up.",
  replies: [{ id: "r1", staffName: "Sam", body: "Try again now.", createTime: t, sendTime: t }],
};

beforeEach(() => {
  resetApi();
  reply("GetMe", ok({ identityId: "s1", email: "sam@patchpilot.test", displayName: "Sam", roles: ["STAFF_ROLE_SUPPORT"] }));
});
afterEach(cleanup);

function render() {
  renderWithClient(
    <SessionGate returnTo="/contact/c1">
      <ContactView requestId="c1" />
    </SessionGate>,
  );
}

describe("ContactView", () => {
  it("shows the message and replies, sends a reply and closes", async () => {
    reply("GetContactRequest", ok(request));
    reply("ReplyContactRequest", ok({ replyId: "r2" }));
    reply("CloseContactRequest", ok({}));
    render();
    expect(await screen.findByText("I can't finish sign-up.")).toBeTruthy();
    expect(screen.getByText("Try again now.")).toBeTruthy();
    expect(screen.getByText("Emailed")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Your reply"), { target: { value: "Fixed." } });
    fireEvent.click(screen.getByRole("button", { name: "Send reply" }));
    await vi.waitFor(() => expect(bodies.ReplyContactRequest?.[0]).toEqual({ requestId: "c1", body: "Fixed." }));
    fireEvent.click(screen.getByRole("button", { name: "Close request" }));
    await vi.waitFor(() => expect(bodies.CloseContactRequest?.[0]).toEqual({ requestId: "c1" }));
  });

  it("takes no replies once closed", async () => {
    reply("GetContactRequest", ok({ ...request, request: { ...request.request, state: "closed", closeTime: t } }));
    render();
    expect(await screen.findByText(/takes no more replies/)).toBeTruthy();
    expect(screen.queryByLabelText("Your reply")).toBeNull();
  });

  it("says when a reply is refused", async () => {
    reply("GetContactRequest", ok(request));
    reply("ReplyContactRequest", { status: 400, body: { code: "failed_precondition", message: "closed" } });
    render();
    fireEvent.change(await screen.findByLabelText("Your reply"), { target: { value: "x" } });
    fireEvent.click(screen.getByRole("button", { name: "Send reply" }));
    expect((await screen.findByRole("alert")).textContent).toContain("This request is closed");
  });

  it("shows a missing request as not found", async () => {
    reply("GetContactRequest", { status: 404, body: { code: "not_found", message: "not found" } });
    render();
    expect(await screen.findByText("Contact request not found.")).toBeTruthy();
  });

  it("refuses staff without the support role", async () => {
    reply("GetMe", ok({ identityId: "s3", email: "ops@patchpilot.test", displayName: "Olu", roles: ["STAFF_ROLE_OPERATIONS"] }));
    render();
    expect(await screen.findByText("Support staff only.")).toBeTruthy();
    expect(bodies.GetContactRequest).toBeUndefined();
  });
});
