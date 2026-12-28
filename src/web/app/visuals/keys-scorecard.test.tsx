import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { KeysScorecard } from "./keys-scorecard";

describe("KeysScorecard", () => {
  afterEach(cleanup);

  it("asks the question and answers it for each tool with a word, not colour alone", () => {
    render(<KeysScorecard />);
    expect(screen.getByRole("figure", { name: "Who can publish to your users' devices?" })).toBeTruthy();
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["PatchPilot", "Expo EAS Update", "Bitrise CodePush", "App Center CodePush"]);
    const appCenter = screen.getByRole("heading", { name: "App Center CodePush" }).closest("li")!;
    expect(within(appCenter).getByText("No")).toBeTruthy();
    expect(within(appCenter).getByText(/retired/)).toBeTruthy();
  });

  it("outlines PatchPilot's card and sources every card", () => {
    render(<KeysScorecard />);
    const cards = screen.getAllByRole("listitem");
    expect(cards[0]?.className).toContain("border-2");
    for (const card of cards) expect(within(card).getAllByRole("link").length).toBeGreaterThan(0);
  });
});
