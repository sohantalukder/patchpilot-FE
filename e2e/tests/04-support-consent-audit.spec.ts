import { expect, test, type Page } from "@playwright/test";

import { as } from "../lib/actors";
import { freshCustomer, rpc } from "../lib/auth";
import { customers, staff, urls } from "../lib/env";
import { fixtures, type Fixtures } from "../lib/fixtures";

/**
 * The P9 support path end to end: a member asks for help with a file, support answers and asks for access from the
 * ticket, the owner allows it inline, support sees the organization, the owner revokes and support loses it. Then
 * security holds the deployment, and every staff step shows in the staff audit log and the customer's Activity.
 */
test.describe.serial("support, consent and audit", () => {
  let f: Fixtures, subject: string, reply: string, holdReason: string, org: string;
  let ticketUrl = "";
  let staffTicketUrl = "";
  let member: Page, support: Page, security: Page;

  test.beforeAll(async ({ browser }) => {
    f = fixtures();
    subject = `Rollout stuck ${f.stamp}`;
    reply = `We're looking at the rollout now (${f.stamp}).`;
    holdReason = `Crash reports spiking after this update (${f.stamp})`;
    org = `${urls.customer}/orgs/${f.gate.id}`;
    member = await as(browser, "member");
    support = await as(browser, "support");
    security = await as(browser, "security");
  });

  test("a member opens a ticket with a log file attached", async () => {
    await member.goto(`${org}/support/new`);
    await member.getByLabel("Subject").fill(subject);
    await member.getByLabel("Message").fill("The staging rollout stopped at 10% and the app logs an error. Log attached.");
    await member.locator('input[type="file"]').setInputFiles({ name: "app.log", mimeType: "text/plain", buffer: Buffer.from(`E/PatchPilot: verify failed ${f.stamp}\n`) });
    await member.getByRole("button", { name: "Open ticket" }).click();
    await member.waitForURL(/\/support\/\d+$/);
    ticketUrl = member.url();
    await expect(member.getByRole("heading", { name: subject })).toBeVisible();
    // The worker checks size, hash and type before the file is attached.
    await expect(member.getByRole("button", { name: "Download app.log" })).toBeVisible({ timeout: 30_000 });
  });

  test("support replies and asks for access from the ticket", async () => {
    await support.goto(`${urls.staff}/tickets`);
    await support.getByRole("link", { name: subject }).click();
    await support.waitForURL(/\/tickets\/[^/]+$/);
    staffTicketUrl = support.url();
    await expect(support.getByText(f.gate.name).first()).toBeVisible();
    await expect(support.getByRole("button", { name: "Download app.log" })).toBeVisible();
    await support.getByLabel("Your reply").fill(reply);
    await support.getByRole("button", { name: "Send reply" }).click();
    await expect(support.getByRole("list", { name: "Messages" })).toContainText(reply);
    await support.getByRole("button", { name: "Request access" }).click();
    await expect(support.getByText("Access waiting for the owner.")).toBeVisible();
    // Asking is not access.
    expect((await rpc(support, "admin.v1.Support/GetSupportView", { organizationId: f.gate.id })).body.code).toBe("not_found");
  });

  test("the member sees the answer, but only an owner can allow access", async () => {
    await member.goto(ticketUrl);
    const answer = member.getByRole("listitem").filter({ hasText: reply });
    await expect(answer).toContainText("PatchPilot support");
    await expect(answer).toContainText(`${staff.support.firstName} ${staff.support.lastName}`);
    await expect(member.getByText("Waiting for an owner to allow or decline.")).toBeVisible();
    await expect(member.getByRole("button", { name: "Allow access" })).toHaveCount(0);
  });

  test("the owner allows access inline on the ticket and support opens the organization", async ({ browser }) => {
    // Allowing access needs a sign-in within the last 10 minutes.
    const { page: owner, context } = await freshCustomer(browser, customers.owner, new URL(ticketUrl).pathname);
    const request = owner.locator("#access");
    await expect(request).toContainText(`${staff.support.firstName} ${staff.support.lastName}`);
    await request.getByLabel("Allow for").selectOption("1");
    await request.getByRole("button", { name: "Allow access" }).click();
    await expect(request.getByText("Active")).toBeVisible();
    await context.close();

    await support.goto(staffTicketUrl);
    await support.getByRole("link", { name: "Open the organization" }).click();
    await expect(support.getByRole("heading", { name: f.gate.name })).toBeVisible();
    await expect(support.getByText(/Read-only support access until/)).toBeVisible();
    await expect(support.locator("#apps")).toContainText(f.app.name);
    await expect(support.locator("#deployments")).toContainText("active");
  });

  test("the owner revokes, and support loses the organization on reload", async () => {
    const owner = await as(support.context().browser()!, "owner");
    await owner.goto(`${org}/settings/support-access`);
    const access = owner.locator("#support-access");
    await access.getByRole("button", { name: "Revoke" }).click();
    await access.getByRole("button", { name: "End access now" }).click();
    await expect(access.getByText("Revoked").first()).toBeVisible();

    await support.reload();
    await expect(support.getByText("No active access to this organization.")).toBeVisible();
    await expect(support.getByText(f.app.name)).toHaveCount(0);
    expect((await rpc(support, "admin.v1.Support/GetSupportView", { organizationId: f.gate.id })).body.code).toBe("not_found");
  });

  test("security holds the deployment and the customer sees who held it and why", async () => {
    await security.goto(`${urls.staff}/incidents`);
    await security.getByLabel("Organization ID").fill(f.gate.id);
    await security.getByLabel("Deployment ID").fill(f.deploymentId);
    await security.getByLabel("Reason", { exact: true }).fill(holdReason);
    await security.getByRole("button", { name: "Hold deployment" }).click();
    await security.getByRole("button", { name: "Hold it paused now" }).click();
    await expect(security.getByText("Held. It's paused for new installations and listed below.")).toBeVisible();
    await expect(security.locator("#holds tr", { hasText: holdReason })).toContainText("Holding");

    const owner = await as(security.context().browser()!, "owner");
    await owner.goto(`${org}/apps/${f.app.id}/deployments/${f.deploymentId}`);
    const banner = owner.getByRole("status").filter({ hasText: "PatchPilot is holding this deployment paused" });
    await expect(banner).toContainText(holdReason);
    await expect(banner).toContainText(`${staff.security.firstName} ${staff.security.lastName}`);
  });

  test("every staff step is in the staff audit log", async () => {
    await security.goto(`${urls.staff}/audit`);
    const rows = security.locator("#events tbody tr");
    const row = (who: { firstName: string; lastName: string }, action: string, target?: string) =>
      rows.filter({ hasText: `${who.firstName} ${who.lastName}` }).filter({ hasText: action }).filter({ hasText: target ?? "" });
    const ticketId = decodeURIComponent(staffTicketUrl.split("/").pop()!);
    await expect(row(staff.support, "ticket.reply", ticketId).filter({ hasText: "success" })).toHaveCount(1);
    await expect(row(staff.support, "support.request").filter({ hasText: "success" }).first()).toBeVisible();
    await expect(row(staff.support, "support.view", f.gate.id).filter({ hasText: "success" }).first()).toBeVisible();
    // After the owner revoked, the same view was refused, and the refusal is logged too.
    await expect(row(staff.support, "support.view", f.gate.id).filter({ hasText: "denied" }).first()).toBeVisible();
    await expect(row(staff.security, "incident.hold", f.deploymentId).filter({ hasText: "success" })).toHaveCount(1);
    await expect(row(staff.norole, "denied").first()).toBeVisible();
  });

  test("the customer's Activity shows what PatchPilot did, by name of the side, not by ID", async () => {
    const owner = await as(security.context().browser()!, "owner");
    await owner.goto(`${org}/activity`);
    const rows = owner.locator("#events tbody tr");
    const owners = `${customers.owner.firstName} ${customers.owner.lastName}`;
    for (const [who, what] of [
      ["PatchPilot", "Ticket staff reply"],
      ["PatchPilot", "Support request"],
      [owners, "Support approve"],
      ["PatchPilot", "Support view"],
      [owners, "Support revoke"],
      ["PatchPilot", "Deployment hold"],
    ]) {
      await expect(rows.filter({ hasText: who }).filter({ hasText: what }).first(), `${who}: ${what}`).toContainText("Done");
    }
    expect(await owner.locator("#events").innerText()).not.toContain(f.deploymentId);
  });

  test("security releases the hold", async () => {
    await security.goto(`${urls.staff}/incidents`);
    const row = security.locator("#holds tr", { hasText: holdReason });
    await row.getByPlaceholder("Why it is safe to release").fill("Customer confirmed the crash is fixed");
    await row.getByRole("button", { name: "Release" }).click();
    await expect(row).toContainText("Released");
  });
});
