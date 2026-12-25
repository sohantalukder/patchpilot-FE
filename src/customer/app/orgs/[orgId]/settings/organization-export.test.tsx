import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../test-utils";
import { OrganizationExport } from "./organization-export";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  URL.createObjectURL = vi.fn(() => "blob:export");
  URL.revokeObjectURL = vi.fn();
});
afterEach(cleanup);

describe("OrganizationExport", () => {
  it("downloads the archive the API returns", async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    reply("ExportOrganization", ok({ fileName: "patchpilot-export-20261225-120000.zip", archive: btoa("PK") }));
    renderWithClient(<OrganizationExport orgId="o1" />);
    fireEvent.click(screen.getByRole("button", { name: "Download export" }));
    expect(await screen.findByText("Saved patchpilot-export-20261225-120000.zip.")).toBeTruthy();
    expect(bodies.ExportOrganization?.[0]).toEqual({ organizationId: "o1" });
    expect(URL.createObjectURL).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    click.mockRestore();
  });

  it("asks for a fresh sign-in when the API wants one", async () => {
    reply("ExportOrganization", { status: 400, body: { code: "failed_precondition", message: "x" } });
    renderWithClient(<OrganizationExport orgId="o1" />);
    fireEvent.click(screen.getByRole("button", { name: "Download export" }));
    expect((await screen.findByRole("link", { name: "sign in again" })).getAttribute("href")).toContain("reauth=true");
  });

  it("shows the API's reason when an export was refused", async () => {
    reply("ExportOrganization", { status: 409, body: { code: "aborted", message: "conflict: one export every 5 minutes; try again after 12:05 UTC" } });
    renderWithClient(<OrganizationExport orgId="o1" />);
    fireEvent.click(screen.getByRole("button", { name: "Download export" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
  });
});
