import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { IssueStateBadge, IssueStateButtons } from "./issue-state";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("IssueStateBadge", () => {
  it("names the state", () => {
    render(<IssueStateBadge state="ignored" />);
    expect(screen.getByText("Ignored")).toBeTruthy();
  });
});

describe("IssueStateButtons", () => {
  it("leaves out the state the issue has and reports how many changed", async () => {
    const done = vi.fn();
    reply("SetIssueState", ok({ changed: 1 }));
    renderWithClient(<IssueStateButtons orgId="o1" appId="a1" numbers={[4]} current="resolved" onDone={done} />);
    expect(screen.queryByRole("button", { name: "Resolve" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Reopen" }));
    await vi.waitFor(() => expect(done).toHaveBeenCalledWith(1));
    expect(bodies.SetIssueState?.[0]).toEqual({ organizationId: "o1", appId: "a1", numbers: [4], state: "unresolved" });
  });

  it("says who can change states when the API refuses", async () => {
    reply("SetIssueState", refused("permission_denied", "your role does not allow this"));
    renderWithClient(<IssueStateButtons orgId="o1" appId="a1" numbers={[4]} />);
    fireEvent.click(screen.getByRole("button", { name: "Ignore" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
  });
});
