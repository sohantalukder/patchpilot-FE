import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { WindowFrame } from "./window-frame";

describe("WindowFrame", () => {
  afterEach(cleanup);

  it("shows its title above its content and keeps extra classes", () => {
    const { container } = render(
      <WindowFrame title="PatchPilot · Customer console" className="shadow-xl">
        <p>Inside</p>
      </WindowFrame>,
    );
    expect(screen.getByText("PatchPilot · Customer console")).toBeTruthy();
    expect(screen.getByText("Inside")).toBeTruthy();
    expect((container.firstChild as HTMLElement).className).toContain("shadow-xl");
  });
});
