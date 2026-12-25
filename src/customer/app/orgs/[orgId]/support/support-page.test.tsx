import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../test-utils";
import { SupportPage } from "./support-page";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  reply("GetOrganization", ok({ organization: { id: "o1", name: "Acme", myRole: "ROLE_DEVELOPER" } }));
});
afterEach(cleanup);

describe("SupportPage", () => {
  it("lists tickets by number with status and unread replies, linking each thread", async () => {
    reply("ListTickets", ok({ tickets: [{ number: 12, subject: "Rollout stuck", status: "waiting_on_customer", createdByName: "Dev", unread: 2, updateTime: "2026-12-25T10:00:00Z" }] }));
    renderWithClient(<SupportPage orgId="o1" />);
    const link = await screen.findByRole("link", { name: /Rollout stuck/ });
    expect(link.getAttribute("href")).toBe("/orgs/o1/support/12");
    expect(link.textContent).toContain("#12");
    expect(screen.getByText("Waiting on you")).toBeTruthy();
    expect(screen.getByText("2 new replies")).toBeTruthy();
    expect(screen.getByRole("link", { name: "New ticket" }).getAttribute("href")).toBe("/orgs/o1/support/new");
    expect(screen.getByText(/The tickets you opened/)).toBeTruthy();
  });

  it("says when there are no tickets", async () => {
    reply("ListTickets", ok({ tickets: [] }));
    renderWithClient(<SupportPage orgId="o1" />);
    expect(await screen.findByText("No tickets yet.")).toBeTruthy();
  });
});
