import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { StepStrip, quickstartSteps } from "./step-strip";

describe("StepStrip", () => {
  afterEach(cleanup);

  it("links every step in order, with its number in the name", () => {
    render(<StepStrip steps={quickstartSteps} label="Quickstart path" />);
    const nav = screen.getByRole("navigation", { name: "Quickstart path" });
    const links = nav.querySelectorAll("a");
    expect([...links].map((a) => a.getAttribute("href"))).toEqual(quickstartSteps.map((s) => s.href));
    expect(screen.getByRole("link", { name: /^Step 1:\s*Account$/ }).getAttribute("href")).toBe("/docs/get-started#create-account");
    expect(screen.getByRole("link", { name: /^Step 7:\s*Verify$/ })).toBeTruthy();
  });
});
