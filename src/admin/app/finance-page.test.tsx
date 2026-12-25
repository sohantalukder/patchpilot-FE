import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FinancePage } from "./finance-page";
import { SessionGate } from "./session-gate";
import { calls, ok, renderWithClient, reply, resetApi } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const draft = { id: "p2", code: "pro", version: 2, name: "Pro", priceCents: 3900, maxApps: 20, monthlyActivations: 100000, seats: 10, retentionDays: 90, proposedBy: "s9" };
const mine = { ...draft, id: "p3", version: 3, proposedBy: "s1" };
const unpriced = { id: "p1", code: "starter", version: 1, name: "Starter", priceCents: 900, maxApps: 5, monthlyActivations: 25000, seats: 3, retentionDays: 30, published: true };

function render(roles: string[]) {
  reply("GetMe", ok({ identityId: "s1", email: "bill@patchpilot.test", displayName: "Bill", roles }));
  reply("GetFinanceOverview", ok({
    subscriptions: [{ organizationId: "0194f1c2-7a00-7000-8000-000000000001", planCode: "starter", planVersion: 1, priceCents: 900, status: "active" }],
    adjustments: [{ organizationId: "0194f1c2-7a00-7000-8000-000000000001", id: "adj_1", transactionId: "txn_1", action: "refund", status: "approved", currency: "USD", totalMinor: "900" }],
    listPriceMrrCents: "900",
    failedEvents: 1,
  }));
  reply("ListPlans", ok({ plans: [draft, mine, unpriced] }));
  reply("ListBillingEvents", ok({ events: [{ id: "evt_1", type: "adjustment.created", status: "failed", error: "adjustment's transaction isn't recorded yet", attempts: 1 }] }));
  renderWithClient(
    <SessionGate returnTo="/finance">
      <FinancePage />
    </SessionGate>,
  );
}

describe("FinancePage", () => {
  it("shows billing staff the estimate, subscriptions by ID, refunds and failed events", async () => {
    render(["STAFF_ROLE_BILLING"]);
    expect(await screen.findAllByText("$9.00")).toHaveLength(2); // the MRR estimate and the refund
    expect(screen.getAllByText("0194f1c2-7a00-7000-8000-000000000001", { selector: "td" })).toHaveLength(2); // subscription and refund rows
    expect(await screen.findByText("adjustment's transaction isn't recorded yet")).toBeTruthy();
  });

  it("lets billing staff approve someone else's draft, never their own, and asks for a fresh sign-in when needed", async () => {
    reply("ApprovePlan", { status: 400, body: { code: "failed_precondition", message: "sign in again" } });
    render(["STAFF_ROLE_BILLING"]);
    expect(await screen.findByText("Waiting for another approver")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Approve Pro v3" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Approve Pro v2" }));
    expect(await screen.findByRole("link", { name: "Sign in again" })).toBeTruthy();
  });

  it("retries a failed event", async () => {
    reply("RetryBillingEvent", ok({}));
    render(["STAFF_ROLE_BILLING"]);
    fireEvent.click(await screen.findByRole("button", { name: "Retry adjustment.created evt_1" }));
    expect(await screen.findByText(/Sent back/)).toBeTruthy();
  });

  it("gives staff admins a read-only view", async () => {
    render(["STAFF_ROLE_STAFF_ADMIN"]);
    expect(await screen.findByText("Draft")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Approve/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Propose a version" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Retry/ })).toBeNull();
  });

  it("refuses support staff without asking the API", async () => {
    render(["STAFF_ROLE_SUPPORT"]);
    expect(await screen.findByText("Billing staff and staff admins only.")).toBeTruthy();
    expect(calls).not.toContain("GetFinanceOverview");
  });
});
