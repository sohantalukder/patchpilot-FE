import { describe, expect, it } from "vitest";

import {
  type Cell,
  codepushSources,
  codepushVersus,
  expoSources,
  expoVersus,
  flagColumns,
  flagCompetitors,
  flutterColumns,
  flutterCompetitors,
  keyCards,
  otaColumns,
  otaCompetitors,
  patchpilotFlags,
  patchpilotFlutter,
  patchpilotOta,
  patchpilotStore,
  storeColumns,
  storeCompetitors,
  type ToolRow,
} from "./competitors";

const https = (href: string) => expect(href.startsWith("https://"), href).toBe(true);

const valid = (cell: Cell | undefined, where: string) => {
  expect(["yes", "partial", "no", "unknown"], where).toContain(cell?.level);
  if (cell?.note !== undefined) expect(cell.note.trim(), where).toBeTruthy();
  expect(cell?.note, `${where} repeats its level as a note`).not.toBe("Not documented");
};

describe("competitor data", () => {
  it("gives every over-the-air row a source and a valid cell for every column", () => {
    for (const row of otaCompetitors) {
      expect(row.sources.length, row.name).toBeGreaterThan(0);
      row.sources.forEach((s) => https(s.href));
      for (const c of otaColumns) valid(row.values[c.key], `${row.name}: ${c.key}`);
    }
    for (const c of otaColumns) valid(patchpilotOta[c.key], `PatchPilot: ${c.key}`);
  });

  const matrices = [
    { name: "flag", columns: flagColumns, ours: patchpilotFlags, rows: flagCompetitors },
    { name: "Flutter", columns: flutterColumns, ours: patchpilotFlutter, rows: flutterCompetitors },
    { name: "store", columns: storeColumns, ours: patchpilotStore, rows: storeCompetitors },
  ] as { name: string; columns: readonly { key: string }[]; ours: Record<string, Cell>; rows: ToolRow<string>[] }[];

  for (const m of matrices) {
    it(`gives every ${m.name} row a source and a valid cell for every column`, () => {
      for (const row of m.rows) {
        expect(row.sources.length, row.name).toBeGreaterThan(0);
        row.sources.forEach((s) => https(s.href));
        for (const c of m.columns) valid(row.values[c.key], `${row.name}: ${c.key}`);
      }
      for (const c of m.columns) valid(m.ours[c.key], `PatchPilot: ${c.key}`);
    });
  }

  it("covers the tools each platform is weighed against", () => {
    expect(flutterCompetitors.map((r) => r.name)).toEqual(["Shorebird", "Firebase Remote Config", "ConfigCat"]);
    expect(flagCompetitors.map((r) => r.name)).toEqual(["Firebase Remote Config", "LaunchDarkly", "ConfigCat", "Statsig"]);
    expect(storeCompetitors.map((r) => r.name)).toEqual(["Fastlane", "Bitrise Release Management", "Codemagic", "Play Console and App Store Connect"]);
  });

  it("never claims PatchPilot pushes Dart or native code", () => {
    expect(patchpilotFlutter.code.level).toBe("no");
  });

  it("fills both sides of the versus tables, in a group, and sources them over https", () => {
    for (const r of [...expoVersus, ...codepushVersus]) {
      expect(r.group.trim(), r.feature).toBeTruthy();
      valid(r.patchpilot, `${r.feature}: PatchPilot`);
      valid(r.rival, `${r.feature}: rival`);
    }
    [...expoSources, ...codepushSources].forEach((s) => https(s.href));
  });

  it("sources every keys scorecard card from a vendor page or PatchPilot's docs", () => {
    for (const c of keyCards) {
      expect(c.sources.length, c.name).toBeGreaterThan(0);
      for (const s of c.sources) expect(s.href.startsWith("https://") || s.href.startsWith("/docs/"), s.href).toBe(true);
    }
  });

  it("states no prices", () => {
    const text = JSON.stringify([otaCompetitors, flagCompetitors, flutterCompetitors, storeCompetitors, expoVersus, codepushVersus, patchpilotOta, patchpilotFlags, patchpilotFlutter, patchpilotStore, keyCards]);
    expect(text).not.toMatch(/[$€£]\s?\d|\bper month\b|\/mo\b|\bprice/i);
  });
});
