import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SiteHeader } from "./site-header";

describe("SiteHeader", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  async function renderWith(console: string) {
    vi.stubEnv("NEXT_PUBLIC_CONSOLE_URL", console);
    vi.resetModules();
    const { SiteHeader: Header } = await import("./site-header");
    render(<Header />);
  }

  it("offers Sign in and Create an account when a console is configured", async () => {
    await renderWith("https://app.example.com");
    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("https://app.example.com/api/v1/auth/login?returnTo=%2F");
    expect(screen.getByRole("link", { name: "Create an account" }).getAttribute("href")).toMatch(/signup=true$/);
  });

  it("always shows Sign in and Create an account, pointing at the local console in development", async () => {
    await renderWith("");
    expect(screen.getByRole("link", { name: "Create an account" }).getAttribute("href")).toBe("http://127.0.0.1:3000/api/v1/auth/login?returnTo=%2F&signup=true");
    expect(screen.getByRole("link", { name: "Sign in" })).toBeTruthy();
  });

  it("links to the comparison", () => {
    render(<SiteHeader />);
    expect(within(screen.getByRole("navigation", { name: "Site" })).getByRole("link", { name: "Compare" }).getAttribute("href")).toBe("/compare");
  });

  it("links home, to the home page sections and to the docs", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "PatchPilot home" }).getAttribute("href")).toBe("/");
    const nav = within(screen.getByRole("navigation", { name: "Site" }));
    expect(nav.getByRole("link", { name: "Docs" }).getAttribute("href")).toBe("/docs");
    expect(nav.getByRole("link", { name: "Security" }).getAttribute("href")).toBe("/#security");
    expect(nav.getByRole("link", { name: "Support" }).getAttribute("href")).toBe("/support");
  });
});
