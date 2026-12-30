import { cleanup, fireEvent, screen } from "@testing-library/react";
import { Role, type Organization } from "@patchpilot/api/customer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "./test-utils";
import { RestoreOrganization } from "./restore-organization";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("RestoreOrganization", () => {
  it("says when the organization goes and restores it", async () => {
    reply("RestoreOrganization", ok({ organization: { id: "o1", name: "Acme" } }));
    const org = { id: "o1", name: "Acme", myRole: Role.OWNER, deleteTime: { seconds: BigInt(1801180800), nanos: 0 } } as unknown as Organization;
    renderWithClient(<RestoreOrganization org={org} />);
    expect(screen.getByText(/Deletes/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Restore Acme" }));
    await vi.waitFor(() => expect(bodies.RestoreOrganization?.[0]).toEqual({ organizationId: "o1" }));
  });
});
