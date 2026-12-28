import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ContactPage } from "./contact-page";
import { SessionGate } from "./session-gate";
import { bodies, choose, ok, renderWithClient, reply, resetApi, unavailable } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const row = { id: "c1", email: "ada@example.com", name: "Ada", topic: "sales", state: "open", createTime: "2026-12-28T10:00:00Z", read: false };

function render(roles: string[]) {
  reply("GetMe", ok({ identityId: "s1", email: "sam@patchpilot.test", displayName: "Sam", roles }));
  renderWithClient(
    <SessionGate returnTo="/contact">
      <ContactPage />
    </SessionGate>,
  );
}

describe("ContactPage", () => {
  it("lists requests, marks unread ones and filters by state", async () => {
    reply("ListContactRequests", ok({ requests: [row] }));
    render(["STAFF_ROLE_SUPPORT"]);
    const link = await screen.findByRole("link", { name: /Ada/ });
    expect(link.getAttribute("href")).toBe("/contact/c1");
    expect(screen.getByText("(unread)")).toBeTruthy();
    expect(screen.getByText("Sales")).toBeTruthy();
    expect(screen.getByText("New")).toBeTruthy();
    await choose(screen.getByRole("combobox", { name: "State" }), "Closed");
    await vi.waitFor(() => expect(bodies.ListContactRequests?.at(-1)).toEqual({ state: "closed", pageSize: 50 }));
  });

  it("shows an empty inbox", async () => {
    reply("ListContactRequests", ok({ requests: [] }));
    render(["STAFF_ROLE_SUPPORT"]);
    expect(await screen.findByText("No contact requests.")).toBeTruthy();
  });

  it("offers a retry when the list fails", async () => {
    reply("ListContactRequests", unavailable);
    render(["STAFF_ROLE_SUPPORT"]);
    expect(await screen.findByRole("button", { name: /Try again|Retry/ })).toBeTruthy();
  });

  it("tells staff without the support role the inbox is not theirs", async () => {
    render(["STAFF_ROLE_OPERATIONS"]);
    expect(await screen.findByText("Support staff only.")).toBeTruthy();
    expect(bodies.ListContactRequests).toBeUndefined();
  });
});
