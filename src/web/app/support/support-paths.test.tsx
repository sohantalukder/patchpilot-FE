import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { signInUrl } from "../console-url";
import { SupportPaths } from "./support-paths";

afterEach(cleanup);

describe("SupportPaths", () => {
  it("gives each path a real link to where it goes", () => {
    render(<SupportPaths />);
    const href = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
    expect(href("Sign in to open a ticket")).toBe(signInUrl);
    expect(href("Write to us")).toBe("#contact-form");
    expect(href("Report a vulnerability")).toBe("/docs/security");
    expect(href("Get started")).toBe("/docs/get-started");
    expect(href("Troubleshooting")).toBe("/docs/troubleshooting");
    expect(href("FAQ")).toBe("/docs/faq");
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(4);
  });
});
