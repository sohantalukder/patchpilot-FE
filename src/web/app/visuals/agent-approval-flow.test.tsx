import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AgentApprovalFlow } from "./agent-approval-flow";

describe("AgentApprovalFlow", () => {
  afterEach(cleanup);

  it("names both drawings, captions the figure and gives a text version", () => {
    render(<AgentApprovalFlow />);
    expect(screen.getAllByRole("img", { name: "How an AI agent's deployment request reaches devices" })).toHaveLength(2);
    expect(screen.getByRole("figure").querySelector("figcaption")?.textContent).toContain("holds no signing key");
    const list = within(screen.getByRole("group")).getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(5);
    expect(list.textContent).toContain("another member approves");
    expect(list.textContent).toContain("sign and publish each rollout step with the CLI");
  });
});
