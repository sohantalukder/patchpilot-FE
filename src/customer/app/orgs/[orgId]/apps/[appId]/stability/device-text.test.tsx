import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DeviceText } from "./device-text";

afterEach(cleanup);

describe("DeviceText", () => {
  it("renders markup a device sent as literal text", () => {
    const { container } = render(<DeviceText>{'<img src=x onerror="alert(1)"><b>bold</b>'}</DeviceText>);
    expect(screen.getByText('<img src=x onerror="alert(1)"><b>bold</b>')).toBeTruthy();
    expect(container.querySelector("img, b")).toBeNull();
  });

  it("isolates a right-to-left override so it can't reorder the text around it", () => {
    render(
      <p>
        Error: <DeviceText>{"‮gnp.exe"}</DeviceText> in cart
      </p>,
    );
    const run = screen.getByText("‮gnp.exe");
    expect(run.tagName).toBe("BDI");
    expect(run.getAttribute("dir")).toBe("auto");
    expect(run.className).toContain("[unicode-bidi:isolate]");
  });
});
