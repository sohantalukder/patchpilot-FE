import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { HelpLinks } from "./help-links";

afterEach(cleanup);

describe("HelpLinks", () => {
  it("always shows docs, issues and community, opening in a new tab", () => {
    render(<HelpLinks />);
    for (const name of [/Docs/, /GitHub issues/, /Discord/]) {
      const link = screen.getByRole("link", { name });
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
      expect(link.getAttribute("href")).toMatch(/^https?:\/\//);
    }
  });
});
