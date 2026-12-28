import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("AI agents and MCP docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["AI agents and MCP"]);
    for (const id of ["overview", "flow", "build", "tokens", "claude-code", "codex", "any-client", "security", "skills"]) {
      expect(document.getElementById(id)?.tagName).toBe("SECTION");
    }
  });

  it("lists every tool as read or draft, and no tool that signs, publishes or approves", () => {
    render(<Page />);
    const rows = [...(document.getElementById("overview")?.querySelectorAll("tbody tr") ?? [])].map((r) => [...r.querySelectorAll("td")].map((c) => c.textContent));
    expect(rows).toHaveLength(16);
    expect(rows.filter((r) => r[1] === "Draft").map((r) => r[0])).toEqual(["validate_update", "request_deployment"]);
    expect(rows.every((r) => r[1] === "Read" || r[1] === "Draft")).toBe(true);
    expect(rows.some((r) => /publish|approve|sign|pause|resume|withdraw|rollback|key|token/.test(r[0] ?? ""))).toBe(false);
  });

  it("shows the approval flow and the install commands", () => {
    render(<Page />);
    expect(document.getElementById("flow")?.querySelectorAll("svg[role=img]")).toHaveLength(2);
    expect(document.getElementById("claude-code")?.textContent).toContain("claude plugin install patchpilot@patchpilot");
    expect(document.getElementById("codex")?.textContent).toContain('default_tools_approval_mode = "writes"');
    expect(document.getElementById("build")?.textContent).toContain("go build -o bin/patchpilot ./cmd/patchpilot");
  });
});
