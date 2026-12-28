import type { Cell, Source } from "../compare/competitors";
import { LevelLegend, LevelMark } from "./level-mark";

export type MatrixTool = { name: string; sources?: Source[] };
export type MatrixRow = { feature: string; group: string; cells: Cell[] };

type Props = { label: string; tools: MatrixTool[]; rows: MatrixRow[] };

type Column<K extends string> = { key: K; label: string; group: string };
type Rival<K extends string> = { name: string; values: Record<K, Cell>; sources: Source[] };

/** Tools and rows for a matrix from column definitions, PatchPilot's cells and each rival's. `keys` picks and orders a subset of rows. */
export function matrixFrom<K extends string>(
  ours: MatrixTool,
  columns: readonly Column<K>[],
  patchpilot: Record<K, Cell>,
  rivals: Rival<K>[],
  keys?: readonly K[],
): { tools: MatrixTool[]; rows: MatrixRow[] } {
  const picked = keys ? keys.map((k) => columns.find((c) => c.key === k)!) : columns;
  return {
    tools: [ours, ...rivals.map((r) => ({ name: r.name, sources: r.sources }))],
    rows: picked.map((c) => ({ feature: c.label, group: c.group, cells: [patchpilot[c.key], ...rivals.map((r) => r.values[c.key])] })),
  };
}

const ours = "border-x-2 border-x-info";
const stickyCol = "sticky left-0 z-10 w-32 min-w-32 bg-card text-left align-top shadow-[1px_0_0_var(--color-border)] sm:w-52 sm:min-w-52";

function groups(rows: MatrixRow[]) {
  const byGroup = new Map<string, MatrixRow[]>();
  for (const r of rows) byGroup.set(r.group, [...(byGroup.get(r.group) ?? []), r]);
  return [...byGroup];
}

/**
 * Capabilities as rows, grouped, against tools as columns. Each cell gives a level as an icon and a word, then a short
 * note. The first column stays put while the table scrolls sideways inside a focusable region, and PatchPilot's column
 * is outlined.
 */
export function CapabilityMatrix({ label, tools, rows }: Props) {
  const hl = (i: number) => (tools[i]?.name === "PatchPilot" ? ours : "");
  const hasSources = tools.some((t) => t.sources?.length);
  return (
    <div>
      <LevelLegend />
      <p className="mt-2 text-sm leading-6 text-muted-foreground">PatchPilot&apos;s column is outlined.</p>
      <div role="region" aria-label={label} tabIndex={0} className="mt-4 overflow-x-auto rounded-xl border bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        <table className="w-full border-collapse text-left text-sm leading-6">
          <caption className="sr-only">{label}</caption>
          <thead>
            <tr>
              <th scope="col" className={`${stickyCol} border-b bg-muted px-4 py-3 font-medium`}>
                Capability
              </th>
              {tools.map((t, i) => (
                <th key={t.name} scope="col" className={`min-w-48 border-b bg-muted sm:min-w-56 px-4 py-3 align-bottom font-semibold ${hl(i)} ${hl(i) && "border-t-2 border-t-info"}`}>
                  {t.name}
                </th>
              ))}
            </tr>
          </thead>
          {groups(rows).map(([group, items]) => (
            <tbody key={group}>
              <tr>
                <th scope="rowgroup" colSpan={tools.length + 1} className="border-b bg-muted/50 px-4 pt-5 pb-2 font-semibold text-foreground">
                  <span className="sticky left-4">{group}</span>
                </th>
              </tr>
              {items.map((r) => (
                <tr key={r.feature}>
                  <th scope="row" className={`${stickyCol} border-b px-4 py-3 font-medium`}>
                    {r.feature}
                  </th>
                  {r.cells.map((c, i) => (
                    <td key={i} className={`border-b px-4 py-3 align-top ${hl(i)}`}>
                      <LevelMark level={c.level} />
                      {c.note && <span className="mt-1 block text-muted-foreground">{c.note}</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
          {hasSources && (
            <tfoot>
              <tr>
                <th scope="row" className={`${stickyCol} px-4 py-3 font-medium`}>
                  Sources
                </th>
                {tools.map((t, i) => (
                  <td key={t.name} className={`px-4 py-3 align-top ${hl(i)} ${hl(i) && "border-b-2 border-b-info"}`}>
                    {t.sources?.map((s) => (
                      <a key={s.href} href={s.href} className="block font-medium text-brand-text underline decoration-brand-text/40 underline-offset-4 hover:decoration-brand-text">
                        {s.label}
                      </a>
                    ))}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
