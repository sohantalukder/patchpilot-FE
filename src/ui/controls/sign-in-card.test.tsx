import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SignInCard } from "./sign-in-card";

describe("SignInCard", () => {
  afterEach(cleanup);

  it("is a centred card with a text link for the second way in when there is no aside", () => {
    render(
      <SignInCard href="/login" secondary={{ lead: "New here?", label: "Create an account", href: "/signup" }}>
        One line.
      </SignInCard>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Sign in to PatchPilot" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/login");
    expect(screen.getByRole("link", { name: "Create an account" }).className).toContain("underline");
    expect(screen.queryByText("Brand panel")).toBeNull();
  });

  it("splits the page around the aside and makes the second way in a full button", () => {
    render(
      <SignInCard href="/login" aside={<p>Brand panel</p>} below={<p>Status</p>} secondary={{ lead: "New here?", label: "Create an account", href: "/signup" }}>
        One line.
      </SignInCard>,
    );
    expect(screen.getByText("Brand panel")).toBeTruthy();
    expect(screen.getByText("Status")).toBeTruthy();
    const create = screen.getByRole("link", { name: "Create an account" });
    expect(create.getAttribute("href")).toBe("/signup");
    expect(create.className).not.toContain("underline");
  });
});
