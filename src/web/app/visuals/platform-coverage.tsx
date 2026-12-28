import { Atom, Bot, BrainCircuit, Feather, Layers, type LucideIcon, Play, Smartphone, Store } from "lucide-react";
import type { CSSProperties } from "react";

import { Diagram, note } from "./diagram";

type Kind = "code" | "data" | "store" | "agent";

type Spoke = { name: string; Icon: LucideIcon; kind: Kind; gets: string; detail: [string, string] };

const kindWord: Record<Kind, string> = {
  code: "Code updates and data",
  data: "Data: config, flags, resources",
  store: "Store releases",
  agent: "Read and draft, over MCP",
};

/** Left of the hub: the frameworks. Right: the stores and AI agents. */
const left: Spoke[] = [
  { name: "React Native", Icon: Atom, kind: "code", gets: kindWord.code, detail: ["Signed Hermes bundles and assets,", "plus config, flags and resources"] },
  { name: "Flutter", Icon: Feather, kind: "data", gets: "Data", detail: ["Config, flags and resources.", "No Dart code."] },
  { name: "Kotlin (Android, JVM)", Icon: Bot, kind: "data", gets: "Data", detail: ["Config, flags and resources", "read at run time. No native code."] },
  { name: "Swift (iOS)", Icon: Smartphone, kind: "data", gets: "Data", detail: ["Config, flags and resources", "read at run time. No native code."] },
  { name: "Kotlin Multiplatform", Icon: Layers, kind: "data", gets: "Data", detail: ["Config, flags and resources", "from shared code, Android and iOS"] },
];
const right: Spoke[] = [
  { name: "Google Play", Icon: Play, kind: "store", gets: kindWord.store, detail: ["Staged rollout, production", "approvals and status sync"] },
  { name: "App Store Connect", Icon: Store, kind: "store", gets: kindWord.store, detail: ["Phased release, production", "approvals and status sync"] },
  { name: "AI agents (MCP)", Icon: BrainCircuit, kind: "agent", gets: "Read and draft", detail: ["Read status and request deployments.", "People still sign and approve."] },
];
const all = [...left, ...right];

/** Line style per kind, so the kinds differ by dash and end shape as well as colour. Widths go inline because `.draw` sets its own. */
const line: Record<Kind, { cls: string; w: number }> = {
  code: { cls: "draw fill-none stroke-info", w: 3 },
  data: { cls: "fade-up fill-none stroke-info [stroke-dasharray:7_5]", w: 2 },
  store: { cls: "draw fill-none stroke-muted-foreground", w: 2.5 },
  agent: { cls: "fade-up fill-none stroke-muted-foreground [stroke-dasharray:1_6] [stroke-linecap:round]", w: 3 },
};

const d = (s: number): CSSProperties => ({ animationDelay: `${s}s`, ["--d" as string]: `${s * 1000}ms` });

/** The end shape of a spoke at (x, y): a diamond for code, a ring for data, a square for stores, a triangle for agents. */
function End({ kind, x, y, delay }: { kind: Kind; x: number; y: number; delay: number }) {
  const cls = "pop [transform-box:fill-box] origin-center";
  if (kind === "code") return <path d={`M${x} ${y - 8}L${x + 8} ${y}L${x} ${y + 8}L${x - 8} ${y}z`} className={`${cls} fill-info`} style={d(delay)} />;
  if (kind === "data") return <circle cx={x} cy={y} r="6" className={`${cls} fill-card stroke-info [stroke-width:2.5]`} style={d(delay)} />;
  if (kind === "store") return <rect x={x - 5.5} y={y - 5.5} width="11" height="11" rx="1.5" className={`${cls} fill-muted-foreground`} style={d(delay)} />;
  return <path d={`M${x - 6} ${y - 6.5}L${x + 6} ${y}L${x - 6} ${y + 6.5}z`} className={`${cls} fill-card stroke-muted-foreground [stroke-width:2]`} style={d(delay)} />;
}

/** A small key for the four line kinds, as an inline drawing next to its word. */
function KindSample({ kind }: { kind: Kind }) {
  return (
    <svg viewBox="0 0 44 14" aria-hidden className="h-3.5 w-11 shrink-0 overflow-visible">
      <path d="M1 7H32" className={line[kind].cls.replace(/\b(draw|fade-up)\b/, "")} style={{ strokeWidth: line[kind].w }} />
      <End kind={kind} x={37} y={7} delay={0} />
    </svg>
  );
}

function Hub({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const cx = x + w / 2;
  return (
    <g className="pop [transform-box:fill-box] origin-center">
      <rect x={x} y={y} width={w} height={h} rx="16" className="fill-card stroke-info [stroke-width:2]" />
      <g transform={`translate(${cx - 18} ${y + 16}) scale(1.125)`}>
        <rect width="32" height="32" rx="8" className="fill-brand" />
        <path d="M9.5 22.5 16 16l6.5 6.5" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9.5 15.5 16 9l6.5 6.5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <text x={cx} y={y + h - 34} textAnchor="middle" className="fill-foreground font-sans text-[18px] font-semibold">
        PatchPilot
      </text>
      <text x={cx} y={y + h - 15} textAnchor="middle" className={note}>
        One account, your keys
      </text>
    </g>
  );
}

function Card({ s, x, y, w, h, compact, delay }: { s: Spoke; x: number; y: number; w: number; h: number; compact: boolean; delay: number }) {
  const strong = s.kind === "code" || s.kind === "data";
  return (
    <g className="fade-up" style={d(delay)}>
      <rect x={x} y={y} width={w} height={h} rx="10" className={`fill-card ${s.kind === "code" ? "stroke-info [stroke-width:1.5]" : "stroke-input"}`} />
      <rect x={x + 12} y={y + 12} width="32" height="32" rx="8" className={strong ? "fill-info-soft" : "fill-muted"} />
      <s.Icon x={x + 18} y={y + 18} width={20} height={20} strokeWidth={1.75} className={strong ? "text-info" : "text-muted-foreground"} />
      <text x={x + 54} y={y + 26} className="fill-foreground font-sans text-[15px] font-semibold">
        {s.name}
      </text>
      <text x={x + 54} y={y + 43} className={`font-sans text-[12.5px] font-medium ${strong ? "fill-info" : "fill-muted-foreground"}`}>
        {compact ? kindWord[s.kind] : s.gets}
      </text>
      {!compact &&
        s.detail.map((t, i) => (
          <text key={t} x={x + 12} y={y + 68 + i * 16} className={note}>
            {t}
          </text>
        ))}
    </g>
  );
}

function Wide() {
  const hub = { x: 410, y: 200, w: 220, h: 140 };
  const cy = hub.y + hub.h / 2;
  const cardW = 300;
  const cardH = 98;
  return (
    <>
      <defs>
        <pattern id="coverage-dots" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" className="fill-input" />
        </pattern>
      </defs>
      <rect x="330" y="0" width="380" height="540" fill="url(#coverage-dots)" opacity="0.7" />
      <circle cx={hub.x + hub.w / 2} cy={cy} r="150" className="fill-none stroke-info/15 [stroke-width:1.5]" />
      <circle cx={hub.x + hub.w / 2} cy={cy} r="200" className="fill-none stroke-info/10 [stroke-width:1.5]" />
      {left.map((s, i) => {
        const y = 4 + i * 107;
        const ey = y + cardH / 2;
        const sy = cy + (i - 2) * 22;
        return (
          <g key={s.name}>
            <path d={`M${hub.x} ${sy}C${hub.x - 60} ${sy} ${330 + 50} ${ey} ${330} ${ey}`} className={line[s.kind].cls} style={{ strokeWidth: line[s.kind].w, ["--len" as string]: "320", ...d(0.2 + i * 0.12) }} />
            <End kind={s.kind} x={325} y={ey} delay={0.6 + i * 0.12} />
            <Card s={s} x={20} y={y} w={cardW} h={cardH} compact={false} delay={0.1 + i * 0.08} />
          </g>
        );
      })}
      {right.map((s, i) => {
        const y = 60 + i * 160;
        const ey = y + cardH / 2;
        const sy = cy + (i - 1) * 26;
        const x0 = hub.x + hub.w;
        return (
          <g key={s.name}>
            <path d={`M${x0} ${sy}C${x0 + 60} ${sy} ${710 - 50} ${ey} ${710} ${ey}`} className={line[s.kind].cls} style={{ strokeWidth: line[s.kind].w, ["--len" as string]: "320", ...d(0.4 + i * 0.12) }} />
            <End kind={s.kind} x={715} y={ey} delay={0.8 + i * 0.12} />
            <Card s={s} x={720} y={y} w={cardW} h={cardH} compact={false} delay={0.3 + i * 0.08} />
          </g>
        );
      })}
      <Hub {...hub} />
    </>
  );
}

function Narrow() {
  const hub = { x: 80, y: 4, w: 200, h: 120 };
  const trunk = 22;
  const top = 160;
  const step = 70;
  const lastY = top + (all.length - 1) * step + 28;
  return (
    <>
      <path d={`M180 ${hub.y + hub.h}V${top - 18}H${trunk}V${lastY}`} className="draw fill-none stroke-input" style={{ strokeWidth: 2, ["--len" as string]: "900" }} />
      {all.map((s, i) => {
        const y = top + i * step;
        const ey = y + 28;
        return (
          <g key={s.name}>
            <path d={`M${trunk} ${ey}H${44}`} className={line[s.kind].cls.replace("draw", "fade-up")} style={{ strokeWidth: line[s.kind].w, ...d(0.3 + i * 0.08) }} />
            <End kind={s.kind} x={44} y={ey} delay={0.4 + i * 0.08} />
            <Card s={s} x={54} y={y} w={302} h={56} compact delay={0.1 + i * 0.06} />
          </g>
        );
      })}
      <Hub {...hub} />
    </>
  );
}

/**
 * One account, every platform: PatchPilot in the middle, with a spoke to each framework, store and AI agents. The
 * spoke's dash and end shape say what travels along it (code, data, store release or agent access), and a key in the
 * caption names each one in words.
 */
export function PlatformCoverage() {
  return (
    <Diagram
      id="platform-coverage"
      title="What PatchPilot covers on each platform"
      desc="PatchPilot sits in the middle. React Native gets signed code updates and data. Flutter, Kotlin, Swift and Kotlin Multiplatform get signed data: config, flags and resources, no code. Google Play and App Store Connect get store release control. AI agents read status and request deployments over MCP."
      wide={{ viewBox: "0 0 1040 540", draw: () => <Wide /> }}
      narrow={{ viewBox: "0 0 360 724", draw: () => <Narrow /> }}
      caption={
        <>
          <span className="block">
            One account covers every platform. Only React Native gets code updates; the others get signed data. Ask Support for access
            to the SDK packages and the CLI.
          </span>
          <span className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            {(Object.keys(kindWord) as Kind[]).map((k) => (
              <span key={k} className="inline-flex items-center gap-2 text-foreground">
                <KindSample kind={k} />
                {kindWord[k]}
              </span>
            ))}
          </span>
        </>
      }
      text={
        <ul className="list-disc space-y-1 pl-6">
          {all.map((s) => (
            <li key={s.name}>
              {s.name}: {kindWord[s.kind].toLowerCase()}. {s.detail.join(" ")}
            </li>
          ))}
        </ul>
      }
    />
  );
}
