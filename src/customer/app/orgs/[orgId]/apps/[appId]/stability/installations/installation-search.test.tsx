import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { InstallationSearch } from "./installation-search";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const as = (role: string) => reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Shop", myRole: role }] }));

async function search(text: string) {
  fireEvent.change(await screen.findByRole("textbox"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Find" }));
}

describe("InstallationSearch", () => {
  it("finds installations by short ID and links each one", async () => {
    as("ROLE_VIEWER");
    reply("FindInstallations", ok({ installations: [{ id: "0123456789abcdef", platform: "ios", appVersion: "2.4.1", lastSeenTime: "2026-12-31T09:00:00Z" }] }));
    renderWithClient(<InstallationSearch orgId="o1" appId="a1" />);
    await search(" 01234567 ");
    const link = await screen.findByRole("link", { name: "0123456789abcdef" });
    expect(link.getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/installations/0123456789abcdef");
    expect(bodies.FindInstallations?.[0]).toEqual({ organizationId: "o1", appId: "a1", query: "01234567" });
  });

  it("refuses a user ID hash from a role that can't see them, before asking the API", async () => {
    as("ROLE_VIEWER");
    renderWithClient(<InstallationSearch orgId="o1" appId="a1" />);
    await search("a".repeat(32));
    expect(await screen.findByText("Only owners, admins and developers can search by user ID hash.")).toBeTruthy();
    expect(bodies.FindInstallations).toBeUndefined();
  });

  it("searches by user ID hash for a developer and says when nothing matches", async () => {
    as("ROLE_DEVELOPER");
    reply("FindInstallations", ok({ installations: [] }));
    renderWithClient(<InstallationSearch orgId="o1" appId="a1" />);
    expect(await screen.findByText(/recorded in the audit log/)).toBeTruthy();
    await search("A".repeat(32));
    expect(await screen.findByText("No installation matches.")).toBeTruthy();
    expect(bodies.FindInstallations?.[0]).toMatchObject({ query: "a".repeat(32) });
  });

  it("explains the billing lockout", async () => {
    as("ROLE_BILLING");
    reply("FindInstallations", refused("permission_denied", "your role does not allow this"));
    renderWithClient(<InstallationSearch orgId="o1" appId="a1" />);
    await search("01234567");
    expect(await screen.findByText("Your role can't see monitoring.")).toBeTruthy();
  });
});
