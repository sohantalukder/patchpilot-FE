import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CapabilityChips } from "./capability-chips";

describe("CapabilityChips", () => {
  afterEach(cleanup);

  it("lists every capability with its word, and says whether each is included", () => {
    render(<CapabilityChips gets={["config", "store"]} label="What Flutter gets" />);
    const items = within(screen.getByRole("list", { name: "What Flutter gets" })).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual([
      "Code updates, not included",
      "Config, included",
      "Flags, not included",
      "Resources, not included",
      "UI updates, not included",
      "Store releases, included",
      "Monitoring, not included",
    ]);
  });
});
