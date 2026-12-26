import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "../../../session-gate";
import { ok, renderWithClient, reply, resetApi } from "../../../test-utils";
import { SettingsPage } from "./settings-page";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function signedInAs(myRole: string) {
  reply("GetMe", ok({ identityId: "i1" }));
  reply("GetOrganization", ok({ organization: { id: "o1", name: "Acme", myRole } }));
  reply("ListGrants", ok({ grants: [] }));
  renderWithClient(
    <SessionGate returnTo="/orgs/o1/settings">
      <SettingsPage orgId="o1" />
    </SessionGate>,
  );
}

describe("SettingsPage", () => {
  it("lets owners rename the organization", async () => {
    signedInAs("ROLE_OWNER");
    expect(((await screen.findByLabelText("Organization name")) as HTMLInputElement).value).toBe("Acme");
    expect(screen.getByRole("button", { name: "Save name" })).toBeTruthy();
  });

  it("tells a developer only admins change settings", async () => {
    signedInAs("ROLE_DEVELOPER");
    expect(await screen.findByText("Only owners and admins change organization settings.")).toBeTruthy();
    expect(screen.queryByLabelText("Organization name")).toBeNull();
    expect(screen.getByRole("heading", { name: /Two-factor authentication/ })).toBeTruthy();
  });
});
