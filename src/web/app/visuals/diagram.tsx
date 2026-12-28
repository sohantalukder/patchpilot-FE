import type { ReactNode } from "react";

export const box = "fill-card stroke-input";
/** A trust boundary: anything inside it is controlled by one party. */
export const zone = "fill-card stroke-muted-foreground [stroke-dasharray:6_5]";
export const label = "fill-foreground font-sans text-[length:calc(var(--dg,1)*15px)] font-semibold";
export const strong = "fill-foreground font-sans text-[length:calc(var(--dg,1)*14px)] font-semibold";
export const note = "fill-muted-foreground font-sans text-[length:calc(var(--dg,1)*13.5px)]";
export const tag = "fill-info font-mono text-[length:calc(var(--dg,1)*12.5px)] font-medium";
export const chip = "fill-info-soft";
export const chipText = "fill-info font-mono text-[length:calc(var(--dg,1)*13.5px)]";

/** An arrow that draws in once when motion is allowed. `len` is roughly the path length, `delay` in seconds. */
export function Arrow({ d, len, head, delay = 0 }: { d: string; len: number; head: string; delay?: number }) {
  return (
    <path
      d={d}
      className="draw fill-none stroke-info"
      style={{ ["--len" as string]: String(len), animationDelay: `${delay}s` }}
      markerEnd={`url(#${head})`}
    />
  );
}

type Layout = { viewBox: string; draw: (head: string) => ReactNode };

type Props = {
  id: string;
  title: string;
  desc: string;
  wide: Layout;
  narrow: Layout;
  caption: ReactNode;
  /** The same content as a list, for anyone who cannot or would rather not read the drawing. */
  text: ReactNode;
};

function Svg({ id, title, desc, className, layout }: { id: string; title: string; desc: string; className: string; layout: Layout }) {
  const head = `${id}-head`;
  return (
    <svg viewBox={layout.viewBox} className={className} role="img" aria-labelledby={`${id}-title`} aria-describedby={`${id}-desc`}>
      <title id={`${id}-title`}>{title}</title>
      <desc id={`${id}-desc`}>{desc}</desc>
      <defs>
        <marker id={head} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" className="fill-info" />
        </marker>
      </defs>
      {layout.draw(head)}
    </svg>
  );
}

/**
 * A docs diagram: a wide drawing when the figure is at least 44rem across, otherwise a stacked drawing capped at 400px.
 * Inside docs prose the wide labels are set 15% larger (`--dg-wide` in globals.css) so they stay readable at the
 * column's width. Then a caption and a text version.
 *
 * Both drawings carry their own title and description; CSS shows one at a time, and `display: none` keeps the other
 * out of the accessibility tree.
 */
export function Diagram({ id, title, desc, wide, narrow, caption, text }: Props) {
  return (
    <figure className="@container mt-6 rounded-xl border bg-card p-4 shadow-xs sm:p-6">
      <Svg id={`${id}-wide`} title={title} desc={desc} layout={wide} className="hidden w-full [--dg:var(--dg-wide,1)] @min-[44rem]:block" />
      <Svg id={`${id}-narrow`} title={title} desc={desc} layout={narrow} className="mx-auto w-full max-w-[400px] @min-[44rem]:hidden" />
      <figcaption className="mt-4 max-w-[38em] text-pretty text-sm leading-6 text-muted-foreground">{caption}</figcaption>
      <details className="mt-3 text-sm leading-6">
        <summary className="cursor-pointer rounded-sm font-medium text-foreground">Text version</summary>
        <div className="mt-2 text-muted-foreground [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6">{text}</div>
      </details>
    </figure>
  );
}
