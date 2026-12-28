import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Hero } from "./hero";
import { RolloutSection } from "./rollout-section";

describe("home page visual sections", () => {
  afterEach(cleanup);

  it("opens with the one h1, both ways in and the update scenario", () => {
    render(<Hero />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Create an account" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Read the quickstart" }).getAttribute("href")).toBe("/docs/quickstart");
    expect(screen.getByText("Illustration: an update reaching one device in an example app.")).toBeTruthy();
  });

  it("shows the rollout simulator with its slider", () => {
    render(<RolloutSection />);
    expect(screen.getByRole("heading", { level: 2, name: /Start small/ })).toBeTruthy();
    expect(screen.getByRole("slider")).toBeTruthy();
  });
});
