import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Webhooks docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Webhooks"]);
    for (const id of ["overview", "endpoint", "payload", "verify", "retries", "rotation"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("verifies the raw body in constant time and refuses old timestamps", () => {
    render(<Page />);
    const code = screen.getByText(/createHmac\("sha256", secret\)/).textContent ?? "";
    expect(code).toContain("express.raw(");
    expect(code).toContain("crypto.timingSafeEqual");
    expect(code).toMatch(/> 300\)/);
    expect(screen.getByText("a152e94b45357d6429f979f46b452a170100fff4611b1de5bf234ceb5e510436")).toBeTruthy();
  });
});
