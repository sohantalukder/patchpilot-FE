import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "./session-gate";
import { SupportPage } from "./support-page";
import { bodies, calls, ok, renderWithClient, reply, resetApi } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const orgId = "0194f1c2-7a00-7000-8000-000000000001";

function render(roles: string[], grants: unknown[] = []) {
  reply("GetMe", ok({ identityId: "s1", email: "sam@patchpilot.test", displayName: "Sam", roles }));
  reply("ListMyGrants", ok({ grants }));
  renderWithClient(
    <SessionGate returnTo="/support">
      <SupportPage />
    </SessionGate>,
  );
}

describe("SupportPage", () => {
  it("lets support staff ask an organization with a reason", async () => {
    reply("RequestAccess", ok({ grant: { id: "g1", organizationId: orgId, purpose: "Customer asked about a paused rollout", status: "requested" } }));
    render(["STAFF_ROLE_SUPPORT"]);
    fireEvent.change(await screen.findByLabelText("Organization ID"), { target: { value: orgId } });
    fireEvent.change(screen.getByLabelText(/^Reason/), { target: { value: "Customer asked about a paused rollout" } });
    fireEvent.click(screen.getByRole("button", { name: "Ask the owners" }));
    await vi.waitFor(() => expect(bodies.RequestAccess?.[0]).toEqual({ organizationId: orgId, purpose: "Customer asked about a paused rollout" }));
    expect(await screen.findByText(/The owners see it under Settings/)).toBeTruthy();
  });

  it("says when a request is already open", async () => {
    reply("RequestAccess", { status: 409, body: { code: "already_exists", message: "x" } });
    render(["STAFF_ROLE_SUPPORT"]);
    fireEvent.change(await screen.findByLabelText("Organization ID"), { target: { value: orgId } });
    fireEvent.change(screen.getByLabelText(/^Reason/), { target: { value: "Following up on the same rollout" } });
    fireEvent.click(screen.getByRole("button", { name: "Ask the owners" }));
    expect(await screen.findByText("You already have an open request or access for this organization.")).toBeTruthy();
  });

  it("links only active grants to the organization, named only while active", async () => {
    render(["STAFF_ROLE_SUPPORT"], [
      { id: "g2", organizationId: orgId, organizationName: "Acme", purpose: "Checking channels", status: "active", requestTime: "2026-12-25T10:00:00Z", expireTime: "2026-12-25T14:00:00Z" },
      { id: "g1", organizationId: "0194f1c2-7a00-7000-8000-000000000002", purpose: "Earlier question", status: "expired", requestTime: "2026-12-24T10:00:00Z" },
    ]);
    expect((await screen.findByRole("link", { name: "Open" })).getAttribute("href")).toBe(`/support/${orgId}`);
    expect(screen.getAllByRole("link", { name: "Open" })).toHaveLength(1);
    expect(screen.getByText("Acme")).toBeTruthy();
    expect(screen.getByText("Ended")).toBeTruthy();
  });

  it("keeps other staff out without calling the API", async () => {
    reply("GetMe", ok({ identityId: "s2", email: "bill@patchpilot.test", displayName: "Bill", roles: ["STAFF_ROLE_BILLING"] }));
    renderWithClient(
      <SessionGate returnTo="/support">
        <SupportPage />
      </SessionGate>,
    );
    expect(await screen.findByText("Support staff only.")).toBeTruthy();
    expect(calls).not.toContain("ListMyGrants");
  });
});
