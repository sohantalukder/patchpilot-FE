import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OrganizationList } from "./organization-list";
import { calls, ok, renderWithClient, reply, resetApi, unavailable } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const acme = { id: "o1", name: "Acme", myRole: "ROLE_OWNER" };

async function renderEmpty() {
  reply("ListOrganizations", ok({ organizations: [] }), ok({ organizations: [acme] }));
  renderWithClient(<OrganizationList />);
  await screen.findByText("You're not in any organization yet.");
  return screen.getByLabelText("Organization name");
}

describe("CreateOrganizationForm", () => {
  it("blocks an empty name without calling the API and links the error to the field", async () => {
    const input = await renderEmpty();
    fireEvent.click(screen.getByRole("button", { name: "Create organization" }));
    expect(screen.getByText("Enter a name for the organization.")).toBeTruthy();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(input.getAttribute("aria-describedby")!)?.textContent).toBe("Enter a name for the organization.");
    expect(calls).not.toContain("CreateOrganization");
  });

  it("creates with the trimmed name and refreshes the list", async () => {
    const input = await renderEmpty();
    reply("CreateOrganization", ok({ organization: acme }));
    fireEvent.change(input, { target: { value: "  Acme  " } });
    fireEvent.click(screen.getByRole("button", { name: "Create organization" }));
    expect(await screen.findByText("Created Acme.")).toBeTruthy();
    expect(await screen.findByText("Owner")).toBeTruthy();
    expect((input as HTMLInputElement).value).toBe("");
  });

  it("shows the API's rejection on the field", async () => {
    const input = await renderEmpty();
    reply("CreateOrganization", { status: 400, body: { code: "invalid_argument", message: "invalid argument: x" } });
    fireEvent.change(input, { target: { value: "Acme" } });
    fireEvent.click(screen.getByRole("button", { name: "Create organization" }));
    expect(await screen.findByText(/The API rejected this name/)).toBeTruthy();
    expect(document.body.textContent).not.toContain("invalid argument: x");
  });

  it("reports other failures generically", async () => {
    const input = await renderEmpty();
    reply("CreateOrganization", unavailable);
    fireEvent.change(input, { target: { value: "Acme" } });
    fireEvent.click(screen.getByRole("button", { name: "Create organization" }));
    expect(await screen.findByText("We couldn't create the organization. Try again.")).toBeTruthy();
  });
});
