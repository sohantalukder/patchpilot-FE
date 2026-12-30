import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SignInProblem } from "./sign-in-problem";

afterEach(cleanup);

describe("SignInProblem", () => {
  it("explains the reason and offers a fresh sign-in, never raw error text", () => {
    render(<SignInProblem reason="cancelled" signInHref="/api/v1/auth/login?returnTo=%2F" other={{ href: "/switch", label: "Use a different account" }} />);
    expect(screen.getByRole("heading", { name: "Sign-in was cancelled." })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Sign in again/ }).getAttribute("href")).toBe("/api/v1/auth/login?returnTo=%2F");
    expect(screen.getByRole("link", { name: "Use a different account" }).getAttribute("href")).toBe("/switch");
  });

  it("reads an unknown or missing reason as an unfinished sign-in", () => {
    render(<SignInProblem reason="<script>" signInHref="/x" />);
    expect(screen.getByRole("heading", { name: "That sign-in didn't finish." })).toBeTruthy();
    expect(screen.queryByText("<script>")).toBeNull();
  });
});
