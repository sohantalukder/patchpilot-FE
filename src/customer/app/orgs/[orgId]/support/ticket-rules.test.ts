import { describe, expect, it } from "vitest";

import { checkPick, contentTypeOf, maxFileBytes } from "./ticket-rules";

const file = (name: string, size = 10) => new File([new Uint8Array(size)], name);

describe("ticket rules", () => {
  it("maps accepted extensions to the API's content types", () => {
    expect(contentTypeOf("Screen Shot.PNG")).toBe("image/png");
    expect(contentTypeOf("app.log")).toBe("text/plain");
    expect(contentTypeOf("trace.json")).toBe("application/json");
    expect(contentTypeOf("tool.exe")).toBeUndefined();
    expect(contentTypeOf(".png")).toBeUndefined();
  });

  it("keeps accepted files and says why others were refused", () => {
    const { keep, error } = checkPick(0, [file("a.png"), file("b.exe"), file("c.zip", maxFileBytes + 1), file("d.txt", 0)]);
    expect(keep.map((f) => f.name)).toEqual(["a.png"]);
    expect(error).toBe("Not added: b.exe isn't a type we accept; c.zip is over 10 MB; d.txt is empty.");
  });

  it("stops at five files per message", () => {
    const { keep, error } = checkPick(4, [file("a.png"), file("b.png")]);
    expect(keep).toHaveLength(1);
    expect(error).toContain("at most 5 files");
  });
});
