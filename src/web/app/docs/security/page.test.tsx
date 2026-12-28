import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import Page from "./page";

describe("Report a vulnerability docs page", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Report a vulnerability"]);
    for (const id of ["report", "scope", "out-of-scope", "rules", "response", "rewards", "safe-harbour"]) {
      expect(document.getElementById(id)?.tagName).toBe("SECTION");
    }
  });

  it("sends reports to the support form when no address is configured", () => {
    vi.stubEnv("SECURITY_CONTACT", "");
    render(<Page />);
    expect(screen.getByRole("link", { name: "support form" }).getAttribute("href")).toBe("/support?topic=security");
    expect(document.getElementById("report")?.textContent).not.toMatch(/not published|not open/);
  });

  it("shows the configured address and links to security.txt", () => {
    vi.stubEnv("SECURITY_CONTACT", "mailto:security@example.test");
    vi.stubEnv("PUBLIC_SITE_ORIGIN", "https://www.example.test");
    render(<Page />);
    expect(screen.getByRole("link", { name: "security@example.test" }).getAttribute("href")).toBe("mailto:security@example.test");
    expect(screen.getByRole("link", { name: "security.txt" }).getAttribute("href")).toBe("/.well-known/security.txt");
  });

  it("labels response times as goals and offers no bounty", () => {
    render(<Page />);
    expect(document.getElementById("response")?.textContent).toContain("not a service level agreement");
    expect(document.getElementById("rewards")?.textContent).toContain("no bug bounty");
  });
});
