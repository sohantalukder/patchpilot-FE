import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "../../../session-gate";
import { calls, ok, renderWithClient, reply, resetApi } from "../../../test-utils";
import { TokensPage } from "./tokens-page";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function signedInAs(myRole: string) {
  reply("GetMe", ok({ identityId: "i1" }));
  reply("GetOrganization", ok({ organization: { id: "o1", name: "Acme", myRole } }));
  reply("ListApiTokens", ok({}));
  renderWithClient(
    <SessionGate returnTo="/orgs/o1/tokens">
      <TokensPage orgId="o1" />
    </SessionGate>,
  );
}

describe("TokensPage", () => {
  it("lets owners create and list tokens", async () => {
    signedInAs("ROLE_OWNER");
    expect(await screen.findByRole("heading", { level: 1, name: "API tokens" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create token" })).toBeTruthy();
    expect(await screen.findByText("No API tokens yet.")).toBeTruthy();
  });

  it("tells a developer only admins manage tokens and never loads them", async () => {
    signedInAs("ROLE_DEVELOPER");
    expect(await screen.findByText("Only owners and admins manage API tokens.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Create token" })).toBeNull();
    expect(calls).not.toContain("ListApiTokens");
  });
});
