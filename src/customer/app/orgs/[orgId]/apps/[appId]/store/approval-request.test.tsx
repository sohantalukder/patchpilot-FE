import { Platform, type StoreAction } from "@patchpilot/api/customer";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { ApprovalRequest } from "./approval-request";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const digest = "ab".repeat(32);
const request = (a: Partial<StoreAction>) =>
  ({
    id: "act-1",
    state: "awaiting_approval",
    runner: "worker",
    approvalDigest: digest,
    canonicalRequest: JSON.stringify({ version: 1, orgId: "org-uuid", appId: "app-uuid", platform: "android", op: "rollout", track: "production", versionCodes: [45], userFraction: 0.5, requestedBy: "person-uuid" }),
    action: { platform: Platform.ANDROID, op: "rollout", track: "production", versionCodes: [45n], userFraction: 0.5, appVersion: "1.2.0" },
    requestedByMe: false,
    requestedByToken: false,
    ...a,
  }) as StoreAction;

describe("ApprovalRequest", () => {
  it("says what happens and renders the request without IDs", () => {
    const { container } = renderWithClient(<ApprovalRequest orgId="o1" appId="a1" action={request({})} canApprove />);
    expect(screen.getByText("Roll out build 45 (1.2.0) on Production to 50%.")).toBeTruthy();
    expect(screen.getByText("50%")).toBeTruthy();
    expect(screen.getByText(`SHA-256 ${digest.slice(0, 16)}…`)).toBeTruthy();
    for (const id of ["org-uuid", "app-uuid", "person-uuid", "act-1"]) expect(container.innerHTML).not.toContain(id);
  });

  it("hides Approve and Reject from the member who asked", () => {
    renderWithClient(<ApprovalRequest orgId="o1" appId="a1" action={request({ requestedByMe: true })} canApprove />);
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Reject" })).toBeNull();
    expect(screen.getByText(/You asked for this change/)).toBeTruthy();
  });

  it("hides them from roles that can't approve", () => {
    renderWithClient(<ApprovalRequest orgId="o1" appId="a1" action={request({})} canApprove={false} />);
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  });

  it("approves with the digest and asks for a fresh sign-in when the API wants one", async () => {
    reply("DecideStoreAction", { status: 400, body: { code: "failed_precondition", message: "failed precondition" } });
    renderWithClient(<ApprovalRequest orgId="o1" appId="a1" action={request({})} canApprove />);
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(await screen.findByRole("link", { name: "Sign in again" })).toBeTruthy();
    expect(bodies.DecideStoreAction?.[0]).toEqual({ organizationId: "o1", appId: "a1", actionId: "act-1", approvalDigest: digest, approve: true });
  });
});
