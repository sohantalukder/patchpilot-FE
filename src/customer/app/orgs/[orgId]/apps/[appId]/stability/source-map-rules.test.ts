import type { SourceContext } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { excerptRows, mapStatus, shortBundle, symbolKind, uploadMapCommand } from "./source-map-rules";

describe("source map rules", () => {
  it("shortens a bundle digest to 12 characters", () => {
    expect(shortBundle("a".repeat(64))).toBe(`${"a".repeat(12)}…`);
    expect(shortBundle("")).toBe("");
  });

  it("names each symbol file kind and what its debug ID is", () => {
    expect(symbolKind("dart_obfuscation")).toEqual({ label: "Dart obfuscation map", id: "build" });
    expect(symbolKind("native_lines").label).toBe("Native lines");
    expect(symbolKind("js_source_map").label).toBe("Source map");
  });

  it("builds the upload command for the platform", () => {
    expect(uploadMapCommand("ios")).toBe("patchpilot symbols upload --platform ios --bundle <path to the built bundle> --map <path to its map>");
  });

  it("names every status in words", () => {
    expect(mapStatus("ready")).toEqual({ label: "Ready", tone: "success" });
    expect(mapStatus("rejected").tone).toBe("danger");
    expect(mapStatus("processing").label).toBe("Processing");
    expect(mapStatus("awaiting_upload").label).toBe("Not uploaded");
    expect(mapStatus("").label).toBe("Not uploaded");
  });

  it("numbers the excerpt around the frame's line", () => {
    const context = { pre: ["a", "b"], line: "c", post: ["d"] } as unknown as SourceContext;
    expect(excerptRows(context, 42n)).toEqual([
      { number: 40, text: "a", here: false },
      { number: 41, text: "b", here: false },
      { number: 42, text: "c", here: true },
      { number: 43, text: "d", here: false },
    ]);
    expect(excerptRows(context, 0n).every((r) => r.number === undefined)).toBe(true);
  });
});
