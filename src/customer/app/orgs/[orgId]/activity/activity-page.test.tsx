import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "../../../session-gate";
import { bodies, calls, ok, renderWithClient, reply, resetApi } from "../../../test-utils";
import { ActivityPage } from "./activity-page";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function render(myRole: string) {
  reply("GetMe", ok({ identityId: "i1" }));
  reply("GetOrganization", ok({ organization: { id: "o1", name: "Acme", myRole } }));
  renderWithClient(
    <SessionGate returnTo="/orgs/o1/activity">
      <ActivityPage orgId="o1" />
    </SessionGate>,
  );
}

describe("ActivityPage", () => {
  it("shows owners who did what, by name, never by ID", async () => {
    reply("ListAuditEvents", ok({ events: [
      { id: "e1", occurTime: "2026-12-25T11:00:00Z", action: "deployment.hold", outcome: "success", actorType: "system", actorId: "00000000-0000-0000-0000-000000000000", actorName: "PatchPilot" },
      { id: "e2", occurTime: "2026-12-25T10:00:00Z", action: "member.role_change", outcome: "denied", actorType: "identity", actorId: "0194f1c2-7a00-7000-8000-000000000009", actorName: "Ola Owner" },
    ] }));
    render("ROLE_OWNER");
    expect(await screen.findByText("Deployment hold")).toBeTruthy();
    expect(screen.getByText("PatchPilot")).toBeTruthy();
    expect(screen.getByText("Ola Owner")).toBeTruthy();
    expect(screen.getByText("Refused")).toBeTruthy();
    expect(screen.queryByText(/0194f1c2/)).toBeNull();
  });

  it("pages with the API's token and searches once typing stops", async () => {
    const ev = (id: string) => ({ id, occurTime: "2026-12-25T11:00:00Z", action: "deployment.hold", outcome: "success", actorType: "system", actorName: "PatchPilot" });
    reply("ListAuditEvents", ok({ events: [ev("e1")], nextPageToken: "t2" }), ok({ events: [ev("e2")] }), ok({ events: [] }));
    render("ROLE_OWNER");
    fireEvent.click(await screen.findByRole("button", { name: "Next page" }));
    expect(await screen.findByText(/Page 2/)).toBeTruthy();
    expect(bodies.ListAuditEvents?.[1]).toMatchObject({ pageToken: "t2", pageSize: 50 });
    expect((screen.getByRole("button", { name: "Next page" }) as HTMLButtonElement).disabled).toBe(true);

    const box = screen.getByLabelText("Search by who or what");
    fireEvent.change(box, { target: { value: "o" } });
    fireEvent.change(box, { target: { value: "ola" } });
    expect(await screen.findByText("Nothing matches.")).toBeTruthy();
    await waitFor(() => expect(bodies.ListAuditEvents?.at(-1)).toMatchObject({ search: "ola" }));
    expect(bodies.ListAuditEvents?.some((b) => (b as { search?: string }).search === "o")).toBe(false);
    expect(bodies.ListAuditEvents?.at(-1)).not.toHaveProperty("pageToken", "t2");
  });

  it("keeps developers out without loading the log", async () => {
    render("ROLE_DEVELOPER");
    expect(await screen.findByText("Only owners and admins see the activity log.")).toBeTruthy();
    expect(calls).not.toContain("ListAuditEvents");
  });
});
