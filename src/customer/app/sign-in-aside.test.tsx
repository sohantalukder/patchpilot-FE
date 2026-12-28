import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SignInAside } from "./sign-in-aside";

describe("SignInAside", () => {
  afterEach(cleanup);

  it("states the promise and the three facts, with the product picture hidden from assistive tech", () => {
    const { container } = render(<SignInAside />);
    expect(screen.getByText("Ship the fix today. Keep the keys on your machine.")).toBeTruthy();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "PatchPilot never holds your signing keys",
      "Every rollout step is signed by your team",
      "A failed update falls back on the device",
    ]);
    const picture = container.querySelector("[aria-hidden='true'].select-none")!;
    expect(picture.textContent).toContain("Update verified");
    expect(picture.textContent).toContain("patchpilot deploy sign 3f9a1c");
  });
});
