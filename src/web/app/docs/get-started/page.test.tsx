import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

async function renderPage(consoleUrl: string, nodeEnv = "test") {
  vi.stubEnv("NEXT_PUBLIC_CONSOLE_URL", consoleUrl);
  vi.stubEnv("NODE_ENV", nodeEnv);
  vi.resetModules();
  const { default: Page } = await import("./page");
  render(<Page />);
}

describe("Get started docs page", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it("has its title as the only h1 and every section anchor", async () => {
    await renderPage("");
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Get started"]);
    for (const id of ["create-account", "sign-in", "create-organization", "invite", "api-token", "two-factor", "next"]) {
      expect(document.getElementById(id)?.tagName).toBe("SECTION");
    }
  });

  it("links to the console's sign-up and sign-in when a console is configured", async () => {
    await renderPage("https://app.example.com");
    expect(screen.getByRole("link", { name: "Create an account" }).getAttribute("href")).toMatch(/signup=true$/);
    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toMatch(/^https:\/\/app\.example\.com\//);
  });

  it("links to the local console in development when none is configured", async () => {
    await renderPage("");
    expect(screen.getByRole("link", { name: "Create an account" }).getAttribute("href")).toBe("http://127.0.0.1:3000/api/v1/auth/login?returnTo=%2F&signup=true");
  });

  it("shows no console link and points to the team console and Support in a production build without a console", async () => {
    await renderPage("", "production");
    expect(screen.queryByRole("link", { name: "Create an account" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
    expect(document.getElementById("create-account")?.textContent).toContain("console address your team uses");
    expect(screen.getByRole("link", { name: "Support" }).getAttribute("href")).toBe("/support");
  });

  it("renders the step path to the quickstart", async () => {
    await renderPage("");
    expect(screen.getByRole("navigation", { name: "From account to first update" }).querySelectorAll("a")).toHaveLength(7);
  });
});
