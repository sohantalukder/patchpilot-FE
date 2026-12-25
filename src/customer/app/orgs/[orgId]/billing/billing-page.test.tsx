import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@patchpilot/ui/toast";

import { SessionGate } from "../../../session-gate";
import { bodies, calls, ok, renderWithClient, reply, resetApi } from "../../../test-utils";
import { BillingPage } from "./billing-page";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));
const opened = vi.hoisted(() => [] as string[]);
vi.mock("./open-external", () => ({ openExternal: (url: string) => opened.push(url) }));

beforeEach(() => {
  resetApi();
  opened.length = 0;
});
afterEach(cleanup);

const free = { code: "free", version: 1, name: "Free", priceCents: 0, maxApps: 2, monthlyActivations: 5000, seats: 1, retentionDays: 7 };
const pro = { code: "pro", version: 1, name: "Pro", priceCents: 2900, maxApps: 20, monthlyActivations: 100000, seats: 10, retentionDays: 90, purchasable: true };

function render(myRole: string, billing: Record<string, unknown>, plans: unknown[] = [free, pro]) {
  reply("GetMe", ok({ identityId: "i1" }));
  reply("GetOrganization", ok({ organization: { id: "o1", name: "Acme", myRole } }));
  reply("GetBilling", ok(billing));
  reply("ListPlans", ok({ plans }));
  renderWithClient(
    <ToastProvider>
      <SessionGate returnTo="/orgs/o1/billing">
        <BillingPage orgId="o1" />
      </SessionGate>
    </ToastProvider>,
  );
}

const freeBilling = { plan: free, month: "2026-12", activationsUsed: "1200", appsUsed: 2, seatsUsed: 1, checkoutAvailable: true, history: [{ month: "2026-12", activations: "1200" }] };

describe("BillingPage", () => {
  it("shows a free owner the plan, usage against limits and a checkout that leaves for Paddle", async () => {
    reply("StartCheckout", ok({ checkoutUrl: "https://pay.example/checkout" }));
    render("ROLE_OWNER", freeBilling);
    expect(await screen.findByRole("heading", { name: "Usage in December 2026" })).toBeTruthy();
    expect(screen.getByRole("meter", { name: "Healthy activations" }).getAttribute("aria-valuetext")).toBe("1,200 of 5,000");
    expect(screen.getByRole("meter", { name: "Apps" }).getAttribute("aria-valuetext")).toBe("2 of 2");
    expect(screen.getByText("No invoices yet.")).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: "Choose Pro" }));
    await vi.waitFor(() => expect(opened[0]).toMatch(/^https:\/\/pay.example\/checkout\?return=/));
    expect(bodies.StartCheckout?.[0]).toEqual({ organizationId: "o1", planCode: "pro" });
    expect(within(screen.getByRole("table")).getByText("Current plan")).toBeTruthy();
  });

  it("upgrades a subscribed plan in place, locks the other plans and confirms with a toast", async () => {
    reply("ChangePlan", ok({}));
    const starter = { ...pro, code: "starter", name: "Starter", priceCents: 900 };
    const business = { ...pro, code: "business", name: "Business", priceCents: 9900 };
    render("ROLE_BILLING", { ...freeBilling, plan: pro, subscription: { plan: pro, status: "active", periodEnd: "2027-01-01T00:00:00Z" } }, [free, starter, pro, business]);
    expect(await screen.findByText(/renews on/)).toBeTruthy();
    expect(await screen.findByRole("button", { name: "Downgrade to Starter" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Switch/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Upgrade to Business" }));
    expect(await screen.findByText(/Changing your plan/)).toBeTruthy();
    expect((screen.getByRole("button", { name: "Downgrade to Starter" }) as HTMLButtonElement).disabled).toBe(true);
    reply("GetBilling", ok({ ...freeBilling, plan: business, subscription: { plan: business, status: "active", periodEnd: "2027-01-01T00:00:00Z" } }));
    expect(await screen.findByText("You're on Business now.", {}, { timeout: 6000 })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Downgrade to Pro" })).toBeTruthy();
    expect(screen.queryByText(/Changing your plan/)).toBeNull();
    expect(bodies.ChangePlan?.[0]).toEqual({ organizationId: "o1", planCode: "business" });
    expect(calls).not.toContain("StartCheckout");
    expect(opened).toEqual([]);
  });

  it("warns during the quota grace and says what keeps working", async () => {
    const future = new Date(Date.now() + 3 * 86400_000).toISOString();
    render("ROLE_ADMIN", { ...freeBilling, activationsUsed: "5001", overLimitTime: new Date().toISOString(), restrictTime: future });
    expect(await screen.findByText("This month's activations passed the plan's limit.")).toBeTruthy();
    expect(screen.getByText(/rollbacks and withdraws are never stopped/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Choose Pro" })).toBeNull(); // admins read, owners and billing buy
  });

  it("explains a failed payment and its grace", async () => {
    render("ROLE_OWNER", { ...freeBilling, plan: pro, subscription: { plan: pro, status: "past_due", graceEnd: "2027-01-08T00:00:00Z" } });
    expect(await screen.findByText("Payment failed")).toBeTruthy();
    expect(screen.getByText(/couldn.t take the last payment/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Manage payment and invoices" })).toBeTruthy();
  });

  it("lists invoices and downloads several at once, each with a fresh link", async () => {
    reply("GetInvoiceLink", ok({ invoiceUrl: "https://inv.example/1.pdf" }));
    const invoice = { status: "completed", currency: "USD", totalMinor: "2900", billTime: "2026-12-01T00:00:00Z" };
    render("ROLE_OWNER", { ...freeBilling, invoices: [{ ...invoice, id: "txn_1", number: "2026-1" }, { ...invoice, id: "txn_2", number: "2026-2" }] });
    expect(await screen.findAllByText("$29.00")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Download invoice 2026-1" }));
    expect((screen.getByRole("button", { name: "Download invoice 2026-2" }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Download invoice 2026-2" }));
    await vi.waitFor(() => expect(opened).toHaveLength(2));
    expect(bodies.GetInvoiceLink?.map((b) => (b as { invoiceId: string }).invoiceId)).toEqual(["txn_1", "txn_2"]);
  });

  it("tells a developer billing is for owners, admins and billing members and never loads it", async () => {
    render("ROLE_DEVELOPER", freeBilling);
    expect(await screen.findByText("Only owners, admins and billing members see billing.")).toBeTruthy();
    expect(calls).not.toContain("GetBilling");
  });

  it("still offers paid plans when checkout isn't connected, and says why it can't open", async () => {
    reply("StartCheckout", { status: 503, body: { code: "unavailable", message: "x" } });
    render("ROLE_OWNER", { ...freeBilling, checkoutAvailable: false });
    expect(await screen.findByText(/can't be bought here yet/)).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: "Choose Pro" }));
    expect(await screen.findByText(/can't be bought yet/)).toBeTruthy();
    expect(opened).toEqual([]);
  });
});
