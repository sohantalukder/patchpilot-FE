import { cleanup, fireEvent, screen } from "@testing-library/react";
import { Role, type Organization } from "@patchpilot/api/customer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi } from "./test-utils";
import { DeleteOrganizationDialog } from "./delete-organization-dialog";

const deleted: string[] = [];
vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  deleted.length = 0;
});
afterEach(cleanup);

const org = { id: "o1", name: "Acme", myRole: Role.OWNER } as Organization;

function open() {
  renderWithClient(<DeleteOrganizationDialog org={org} open onOpenChange={() => undefined} onDeleted={() => deleted.push(org.id)} />);
}

describe("DeleteOrganizationDialog", () => {
  it("deletes only after the exact name is typed, then tells its caller", async () => {
    reply("DeleteOrganization", ok({ deleteTime: "2027-01-29T00:00:00Z" }));
    open();
    const confirm = screen.getByRole("button", { name: "Delete organization" }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Type Acme to confirm"), { target: { value: "acme" } });
    expect(confirm.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Type Acme to confirm"), { target: { value: "Acme" } });
    fireEvent.click(confirm);
    await vi.waitFor(() => expect(deleted).toEqual(["o1"]));
    expect(bodies.DeleteOrganization?.[0]).toEqual({ organizationId: "o1", confirmName: "Acme" });
  });

  it("shows the API's reason when a subscription is still live", async () => {
    reply("DeleteOrganization", refused("failed_precondition", "cancel the subscription in Billing first"));
    open();
    fireEvent.change(screen.getByLabelText("Type Acme to confirm"), { target: { value: "Acme" } });
    fireEvent.click(screen.getByRole("button", { name: "Delete organization" }));
    expect(await screen.findByText(/cancel the subscription in Billing first/i)).toBeTruthy();
  });
});
