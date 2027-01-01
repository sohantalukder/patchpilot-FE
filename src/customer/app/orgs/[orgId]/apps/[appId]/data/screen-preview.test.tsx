import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import resolved from "./screen-resolved.json";
import { RevisionScreens } from "./screen-preview";

const ok = { path: "ui/home.json", resolvedJson: JSON.stringify(resolved), failure: "" };

describe("RevisionScreens", () => {
  it("draws a passing screen with what its taps do", () => {
    render(<RevisionScreens screens={[ok] as never} />);
    expect(screen.getByText("Passes")).toBeTruthy();
    expect(screen.getByText("Weekend menu")).toBeTruthy();
    expect(screen.getByRole("img", { name: "A brunch table" })).toBeTruthy();
    expect(screen.getByText(/Goes to \/menu\/brunch/)).toBeTruthy();
    expect(screen.getByText(/Opens https:\/\/example.com\/terms/)).toBeTruthy();
    expect(screen.getByText(/Calls addToCart\(gift: false, qty: 1, sku: "brunch-box"\)/)).toBeTruthy();
    expect(screen.getByText(/Needs custom components loyaltyBadge/)).toBeTruthy();
  });

  it("shows why devices refuse a screen", () => {
    render(<RevisionScreens screens={[{ path: "ui/bad.json", resolvedJson: "", failure: 'binding: "maxItems" is not a string config value' }] as never} />);
    expect(screen.getByText("Devices refuse it")).toBeTruthy();
    expect(screen.getByText("binding")).toBeTruthy();
    expect(screen.getByText(/Apps show their built-in screen instead/)).toBeTruthy();
  });

  it("shows nothing for a revision without screens", () => {
    const { container } = render(<RevisionScreens screens={[]} />);
    expect(container.innerHTML).toBe("");
  });
});
