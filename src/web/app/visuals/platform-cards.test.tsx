import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PlatformCards } from "./platform-cards";
import { platforms } from "./platform-data";

describe("PlatformCards", () => {
  afterEach(cleanup);

  it("gives every platform a card with its name, status word, capabilities and docs link", () => {
    render(<PlatformCards />);
    for (const p of platforms) {
      const card = screen.getByRole("heading", { level: 3, name: p.name }).closest("li")!;
      expect(card.textContent).toContain(p.status.word);
      expect(screen.getByRole("list", { name: `What ${p.name} can receive` })).toBeTruthy();
      expect(card.querySelector(`a[href="${p.docs.href}"]`)?.textContent).toBe(p.docs.label);
    }
  });

  it("marks Expo as not supported, with nothing included", () => {
    render(<PlatformCards />);
    const expo = screen.getByRole("list", { name: "What Expo can receive" });
    expect(expo.textContent).not.toContain(", included");
    expect(screen.getByRole("heading", { level: 3, name: "Expo" }).closest("li")!.textContent).toContain("Not supported");
  });

  it("only gives React Native code updates", () => {
    render(<PlatformCards />);
    const withCode = platforms.filter((p) => screen.getByRole("list", { name: `What ${p.name} can receive` }).textContent?.includes("Code updates, included"));
    expect(withCode.map((p) => p.id)).toEqual(["react-native"]);
  });
});
