import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OrganizationList } from "./organization-list";
import { ok, renderWithClient, reply, resetApi, unavailable } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("OrganizationList", () => {
  it("lists organizations with the caller's role", async () => {
    reply(
      "ListOrganizations",
      ok({
        organizations: [
          { id: "o1", name: "Acme", myRole: "ROLE_OWNER", createTime: "2026-12-01T00:00:00Z" },
          { id: "o2", name: "Globex", myRole: "ROLE_RELEASE_MANAGER" },
        ],
      }),
    );
    renderWithClient(<OrganizationList />);
    expect(await screen.findByText("Acme")).toBeTruthy();
    expect(screen.getByText("Owner")).toBeTruthy();
    expect(screen.getByText("Release manager")).toBeTruthy();
    expect(screen.getByText("Globex")).toBeTruthy();
  });

  it("shows a retryable error without the raw message", async () => {
    reply("ListOrganizations", unavailable);
    renderWithClient(<OrganizationList />);
    expect(await screen.findByText("We couldn't load your organizations.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    expect(document.body.textContent).not.toContain("10.0.0.5");
  });
});
