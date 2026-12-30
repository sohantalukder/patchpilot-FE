import { cleanup, fireEvent, screen } from "@testing-library/react";
import { Role, type Organization } from "@patchpilot/api/customer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi } from "./test-utils";
import { RenameOrganizationDialog } from "./rename-organization-dialog";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const org = { id: "o1", name: "Acme", myRole: Role.ADMIN } as Organization;

describe("RenameOrganizationDialog", () => {
  it("checks the name, then saves it", async () => {
    reply("RenameOrganization", ok({ organization: { id: "o1", name: "Acme Labs" } }));
    renderWithClient(<RenameOrganizationDialog org={org} open onOpenChange={() => undefined} />);
    fireEvent.change(screen.getByLabelText("Organization name"), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Save name" }));
    expect(screen.getByText("Enter a name for the organization.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Organization name"), { target: { value: " Acme Labs " } });
    fireEvent.click(screen.getByRole("button", { name: "Save name" }));
    await vi.waitFor(() => expect(bodies.RenameOrganization?.[0]).toEqual({ organizationId: "o1", name: "Acme Labs" }));
  });

  it("shows the API's refusal", async () => {
    reply("RenameOrganization", refused("permission_denied", "your role does not allow this"));
    renderWithClient(<RenameOrganizationDialog org={org} open onOpenChange={() => undefined} />);
    fireEvent.change(screen.getByLabelText("Organization name"), { target: { value: "Acme Labs" } });
    fireEvent.click(screen.getByRole("button", { name: "Save name" }));
    expect(await screen.findByText(/your role does not allow this/i)).toBeTruthy();
  });
});
