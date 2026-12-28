import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PlatformPanel } from "./platform-panel";

describe("PlatformPanel", () => {
  afterEach(cleanup);

  it("shows the title, coverage chips, the gap, the matrix and the links", () => {
    render(
      <PlatformPanel
        title="Flutter"
        intro={<p>Signed data.</p>}
        gets={["config", "flags"]}
        gap={<p>No Dart code.</p>}
        matrix={<p>matrix here</p>}
        links={[
          { label: "Detail page", href: "/compare/flutter" },
          { label: "Docs", href: "/docs/sdk/flutter" },
        ]}
      />,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Flutter" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "What PatchPilot sends to Flutter" })).toBeTruthy();
    expect(screen.getByText("The gap")).toBeTruthy();
    expect(screen.getByText("No Dart code.")).toBeTruthy();
    expect(screen.getByText("matrix here")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Detail page" }).getAttribute("href")).toBe("/compare/flutter");
  });
});
