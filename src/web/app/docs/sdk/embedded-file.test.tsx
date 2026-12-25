import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { EmbeddedFile } from "./embedded-file";

describe("EmbeddedFile", () => {
  afterEach(cleanup);

  it("names the platform in the example and lists the root field", () => {
    render(<EmbeddedFile platform="ios" />);
    expect(screen.getByText(/"platform": "ios"/)).toBeTruthy();
    expect(screen.getByText("root")).toBeTruthy();
  });
});
