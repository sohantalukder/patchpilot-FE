import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "../../session-gate";
import { calls, ok, renderWithClient, reply, resetApi } from "../../test-utils";
import { AcceptInvitation } from "./accept-invitation";

vi.mock("../../api", async () => ({ api: (await import("../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const token = "T".repeat(43);

function renderAccept(value: string | null, onSpent = vi.fn()) {
  reply("GetMe", ok({ identityId: "i1", email: "cy@example.com", displayName: "Cy" }));
  renderWithClient(
    <SessionGate returnTo="/invitations/accept">
      <AcceptInvitation token={value} onSpent={onSpent} />
    </SessionGate>,
  );
  return onSpent;
}

describe("AcceptInvitation", () => {
  it("joins only after an explicit press, then links to the organization", async () => {
    reply("AcceptInvitation", ok({ organization: { id: "o1", name: "Acme", myRole: "ROLE_QA" } }));
    const onSpent = renderAccept(token);
    expect(await screen.findByText("cy@example.com")).toBeTruthy();
    expect(calls).not.toContain("AcceptInvitation");
    fireEvent.click(screen.getByRole("button", { name: "Accept invitation" }));
    expect(await screen.findByRole("heading", { name: "You joined Acme" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open Acme" }).getAttribute("href")).toBe("/orgs/o1");
    expect(onSpent).toHaveBeenCalled();
  });

  it("explains an unusable invitation and keeps the token for another account", async () => {
    reply("AcceptInvitation", { status: 400, body: { code: "failed_precondition", message: "this invitation was sent to a different email address" } });
    const onSpent = renderAccept(token);
    fireEvent.click(await screen.findByRole("button", { name: "Accept invitation" }));
    expect(await screen.findByText(/can't be used/)).toBeTruthy();
    expect(document.body.textContent).not.toContain("this invitation was sent");
    expect(onSpent).not.toHaveBeenCalled();
  });

  it("spends the token when the caller is already a member", async () => {
    reply("AcceptInvitation", { status: 409, body: { code: "already_exists", message: "already a member" } });
    const onSpent = renderAccept(token);
    fireEvent.click(await screen.findByRole("button", { name: "Accept invitation" }));
    expect(await screen.findByText("You're already a member of this organization.")).toBeTruthy();
    expect(onSpent).toHaveBeenCalled();
  });

  it("explains an incomplete link without calling the API", async () => {
    renderAccept(null);
    expect(await screen.findByRole("heading", { name: "Invitation link incomplete" })).toBeTruthy();
    expect(calls).not.toContain("AcceptInvitation");
  });
});
