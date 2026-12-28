import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CapabilityMatrix, type MatrixRow, matrixFrom } from "./capability-matrix";

const tools = [{ name: "PatchPilot", sources: [{ label: "Docs", href: "/docs/signing" }] }, { name: "Rival" }];
const rows: MatrixRow[] = [
  { feature: "Signing", group: "Trust and keys", cells: [{ level: "yes", note: "Every plan." }, { level: "partial", note: "Some plans." }] },
  { feature: "Rotation", group: "Trust and keys", cells: [{ level: "yes" }, { level: "unknown" }] },
  { feature: "Self-hosting", group: "Hosting", cells: [{ level: "no" }, { level: "yes" }] },
];

const row = (name: string) => screen.getByRole("rowheader", { name }).closest("tr")!;

describe("CapabilityMatrix", () => {
  afterEach(cleanup);

  it("puts the table in a focusable, labelled scroll region with row and group headers", () => {
    render(<CapabilityMatrix label="Tools compared" tools={tools} rows={rows} />);
    expect(screen.getByRole("region", { name: "Tools compared" }).tabIndex).toBe(0);
    expect(screen.getByRole("columnheader", { name: "Rival" })).toBeTruthy();
    expect(screen.getAllByRole("rowheader").map((h) => h.textContent)).toEqual(expect.arrayContaining(["Trust and keys", "Signing", "Hosting"]));
  });

  it("gives each cell a word and its note, with a legend above", () => {
    render(<CapabilityMatrix label="Tools compared" tools={tools} rows={rows} />);
    expect(within(row("Signing")).getByText("Partial")).toBeTruthy();
    expect(within(row("Signing")).getByText("Some plans.")).toBeTruthy();
    expect(within(row("Rotation")).getByText("Not documented")).toBeTruthy();
    expect(screen.getByRole("list", { name: "Legend" })).toBeTruthy();
  });

  it("outlines PatchPilot's column and links its sources", () => {
    render(<CapabilityMatrix label="Tools compared" tools={tools} rows={rows} />);
    expect(screen.getByRole("columnheader", { name: "PatchPilot" }).className).toContain("border-x-2");
    expect(screen.getByRole("columnheader", { name: "Rival" }).className).not.toContain("border-x-2");
    expect(screen.getByRole("link", { name: "Docs" }).getAttribute("href")).toBe("/docs/signing");
  });

  it("builds tools and rows from column definitions, keeping a picked subset in order", () => {
    const columns = [
      { key: "a", label: "A", group: "G" },
      { key: "b", label: "B", group: "G" },
    ] as const;
    const m = matrixFrom({ name: "PatchPilot" }, columns, { a: { level: "yes" }, b: { level: "no" } }, [
      { name: "Rival", values: { a: { level: "partial", note: "Some." }, b: { level: "unknown" } }, sources: [{ label: "R", href: "https://r.example" }] },
    ], ["b", "a"]);
    expect(m.tools.map((t) => t.name)).toEqual(["PatchPilot", "Rival"]);
    expect(m.rows.map((r) => [r.feature, r.cells.map((c) => c.level)])).toEqual([
      ["B", ["no", "unknown"]],
      ["A", ["yes", "partial"]],
    ]);
  });
});
