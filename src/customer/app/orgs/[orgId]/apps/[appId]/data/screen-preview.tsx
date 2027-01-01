"use client";

import type { DataScreen } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { ImageIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import { customNames, describeAction, readScreen, splitFailure, type ScreenAction, type ScreenNode } from "./screen-rules";

const textStyle: Record<string, string> = { title: "text-lg font-semibold", headline: "text-xl font-semibold", caption: "text-xs", body: "text-sm" };
const toneStyle: Record<string, string> = { muted: "text-muted-foreground", accent: "text-brand", danger: "text-destructive", default: "" };
const buttonStyle: Record<string, string> = {
  primary: "bg-primary text-primary-foreground",
  secondary: "border bg-background",
  plain: "text-brand",
};
const alignItems: Record<string, string> = { start: "items-start", center: "items-center", end: "items-end", stretch: "items-stretch" };

/**
 * A revision's signed UI screens (ADR-0035), each drawn roughly as the SDKs draw it with the app's theme, or the
 * reason a device would refuse it. Images show as labelled frames: the console doesn't download resource files.
 */
export function RevisionScreens({ screens }: { screens: DataScreen[] }) {
  if (screens.length === 0) return null;
  return (
    <section aria-label="Signed screens" className="space-y-3">
      <h3 className="text-sm font-semibold">Signed screens</h3>
      <div className="flex flex-wrap gap-6">
        {screens.map((s) => (
          <ScreenCard key={s.path} screen={s} />
        ))}
      </div>
    </section>
  );
}

function ScreenCard({ screen }: { screen: DataScreen }) {
  const s = screen.failure ? undefined : readScreen(screen.resolvedJson);
  const failure = screen.failure ? splitFailure(screen.failure) : undefined;
  const actions = s ? collectActions(s.root) : [];
  const customs = s ? customNames(s.root) : [];
  return (
    <figure className="w-full max-w-[22rem] min-w-0 space-y-2">
      <figcaption className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-mono text-[13px]">{screen.path}</span>
        {failure ? <Badge variant="danger">Devices refuse it</Badge> : <Badge variant="success">Passes</Badge>}
      </figcaption>
      {failure ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm">
          <span className="font-mono text-[13px]">{failure.kind}</span>
          {failure.reason ? <span className="text-muted-foreground">: {failure.reason}</span> : null}
          <span className="mt-1 block text-muted-foreground">Apps show their built-in screen instead.</span>
        </p>
      ) : s ? (
        <>
          <div className="overflow-hidden rounded-2xl border bg-background p-3 shadow-xs">
            <Node n={s.root} />
          </div>
          {customs.length ? (
            <p className="text-xs text-muted-foreground">
              Needs custom components {customs.join(", ")}. An app that hasn&apos;t registered them shows its built-in screen.
            </p>
          ) : null}
          {actions.length ? (
            <div className="text-xs">
              <p className="font-medium">What taps do</p>
              <ul className="mt-1 space-y-0.5 text-muted-foreground">
                {actions.map(([label, a], i) => (
                  <li key={i}>
                    <span className="text-foreground">{label}</span>: {describeAction(a)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">This screen couldn&apos;t be read.</p>
      )}
    </figure>
  );
}

/** Each tappable component with a short label, in tree order. */
function collectActions(n: ScreenNode): [string, ScreenAction][] {
  const here: [string, ScreenAction][] = [];
  if ("action" in n && n.action) {
    const label =
      n.type === "button" ? n.props.label : n.type === "text" ? n.props.value : n.type === "image" ? n.props.alt : n.type === "custom" ? n.props.name : "Card";
    here.push([label.length > 40 ? `${label.slice(0, 40)}…` : label, n.action]);
  }
  return "children" in n ? [...here, ...n.children.flatMap(collectActions)] : here;
}

function Node({ n }: { n: ScreenNode }): ReactNode {
  const kids = (list: ScreenNode[], stretch = false) =>
    list.map((c, i) => (
      <div key={i} className={stretch ? "w-full min-w-0" : "min-w-0"}>
        <Node n={c} />
      </div>
    ));
  const space = (padding: number, gap?: number): CSSProperties => ({ padding, gap });
  switch (n.type) {
    case "text":
      return <p className={`${textStyle[n.props.style] ?? textStyle.body} ${toneStyle[n.props.tone] ?? ""} break-words`}>{n.props.value}</p>;
    case "image":
      return (
        <div
          role="img"
          aria-label={n.props.alt}
          style={{ aspectRatio: n.props.width && n.props.height ? `${n.props.width} / ${n.props.height}` : "2 / 1" }}
          className="flex w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed bg-muted text-xs text-muted-foreground"
        >
          <ImageIcon aria-hidden className="size-4" />
          <span className="max-w-full truncate px-2 font-mono">{n.props.file}</span>
        </div>
      );
    case "button":
      return <span className={`inline-flex h-9 items-center rounded-full px-4 text-sm font-medium ${buttonStyle[n.props.style] ?? buttonStyle.primary}`}>{n.props.label}</span>;
    case "column":
      return (
        <div className={`flex flex-col ${alignItems[n.props.align] ?? ""}`} style={space(n.props.padding, n.props.gap)}>
          {kids(n.children, n.props.align === "stretch")}
        </div>
      );
    case "row":
      return (
        <div className={`flex flex-row flex-wrap ${alignItems[n.props.align] ?? ""}`} style={space(n.props.padding, n.props.gap)}>
          {kids(n.children)}
        </div>
      );
    case "stack":
      return (
        <div className="grid [&>*]:col-start-1 [&>*]:row-start-1" style={space(n.props.padding)}>
          {kids(n.children)}
        </div>
      );
    case "card":
      return (
        <div className="flex flex-col rounded-lg border bg-card" style={space(n.props.padding)}>
          {kids(n.children)}
        </div>
      );
    case "list":
      return (
        <div className="flex flex-col" style={{ gap: n.props.gap }}>
          {kids(n.children, true)}
        </div>
      );
    case "spacer":
      return <div aria-hidden style={{ width: n.props.size, height: n.props.size }} />;
    case "divider":
      return <hr className="border-border" />;
    case "custom":
      return (
        <div className="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
          Custom component <span className="font-mono text-foreground">{n.props.name}</span>
        </div>
      );
  }
}
