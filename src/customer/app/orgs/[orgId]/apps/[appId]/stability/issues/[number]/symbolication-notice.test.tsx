import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SymbolicationNotice } from "./symbolication-notice";

afterEach(cleanup);

const sha = "0123456789abcdef".repeat(4);

describe("SymbolicationNotice", () => {
  it("names the missing map's bundle and gives the upload command with the event's platform", () => {
    render(<SymbolicationNotice event={{ symbolication: "missing", bundleSha256: sha, platform: "ios" }} />);
    expect(screen.getByRole("note").textContent).toContain("no source map was uploaded for bundle 0123456789ab…");
    expect(screen.getByText("0123456789ab…").getAttribute("title")).toBe(sha);
    expect(screen.getByText("patchpilot symbols upload --platform ios --bundle <path to the built bundle> --map <path to its map>").tagName).toBe("PRE");
    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
    expect(screen.getByText(/upload their map automatically/)).toBeTruthy();
  });

  it("asks for a newer SDK when the app didn't report its bundle", () => {
    render(<SymbolicationNotice event={{ symbolication: "no_digest", bundleSha256: "", platform: "android" }} />);
    expect(screen.getByText(/didn't report which bundle ran/)).toBeTruthy();
    expect(screen.getByText(/Version 0.1.0 and later/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull();
  });

  it("captions a readable stack and shows nothing when no map was needed", () => {
    const { container, rerender } = render(<SymbolicationNotice event={{ symbolication: "ok", bundleSha256: sha, platform: "android" }} />);
    expect(container.textContent).toBe("Read with the source map for bundle 0123456789ab…");
    expect(screen.queryByRole("note")).toBeNull();
    rerender(<SymbolicationNotice event={{ symbolication: "", bundleSha256: "", platform: "android" }} />);
    expect(container.textContent).toBe("");
  });
});
