"use client";

import { timestampDate } from "@bufbuild/protobuf/wkt";
import type { IssueEvent } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { MenuSelect } from "@patchpilot/ui/menu-select";
import { Activity, BatteryLow, CircleAlert, Footprints, Globe, MousePointerClick, PanelsTopLeft, RotateCw, ScrollText, Wifi, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { routes } from "../../../../../../../routes";
import { DeviceText } from "../../device-text";
import { isShortId, platformName } from "../../issue-rules";

/** One section of the issue page: a titled card with an anchor the jump bar links to, and tools on the right. */
export function SectionCard({ id, title, meta, tools, children }: { id: string; title: string; meta?: ReactNode; tools?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3">
        <h2 id={`${id}-title`} className="text-sm font-semibold">
          {title}
        </h2>
        {meta ? <span className="text-xs text-muted-foreground">{meta}</span> : null}
        {tools ? <div className="ml-auto flex flex-wrap items-center gap-1.5">{tools}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** A small toggle in a section header; `on` marks the current choice. */
export function ToolButton({ on = false, onClick, children, label }: { on?: boolean; onClick: () => void; children: ReactNode; label?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={`inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-colors ${on ? "border-transparent bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"}`}
    >
      {children}
    </button>
  );
}

/** Links to every section on the page, in page order. */
export function JumpBar({ sections }: { sections: { id: string; label: string }[] }) {
  return (
    <nav aria-label="Jump to section" className="flex flex-wrap gap-1.5">
      {sections.map((s) => (
        <a key={s.id} href={`#${s.id}`} className="inline-flex h-7 items-center rounded-md border bg-card px-2.5 text-xs text-muted-foreground hover:text-foreground">
          {s.label}
        </a>
      ))}
    </nav>
  );
}

const mono = (v: ReactNode) => <span className="font-mono text-[13px]">{v}</span>;

/** The facts a team checks first, from one event: how it was caught, which code, where. */
/** The event's level: what it sent (since S6), else error when handled and fatal when not. */
export function eventLevel(event: Pick<IssueEvent, "level" | "handled">): string {
  return event.level || (event.handled ? "error" : "fatal");
}

export function Highlights({ event }: { event: IssueEvent }) {
  const items: [string, ReactNode][] = [
    ["Level", eventLevel(event)],
    ["Handled", event.handled ? "yes" : "no"],
    ["Mechanism", mono(event.mechanism || "—")],
    ["Release", mono(event.appBuild ? `${event.appVersion} (${event.appBuild})` : event.appVersion || "—")],
    ["Channel", mono(event.channel || "—")],
    ["Device", <DeviceText key="d">{event.device.model || "—"}</DeviceText>],
    ["OS", `${platformName(event.platform)} ${event.device.osVersion ?? ""}`.trim()],
    ["Launch crash", event.launchCrash ? "yes" : "no"],
    ["Update", mono(event.updateId ? `${event.updateId.slice(0, 8)}…` : "store build")],
    ["Country", event.country || "—"],
    ["Device class", event.device.class ?? "—"],
  ];
  return (
    <SectionCard id="highlights" title="Highlights">
      <dl className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
        {items.map(([k, v]) => (
          <div key={k} className="bg-card px-4 py-2.5">
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="mt-0.5 truncate text-sm">{v}</dd>
          </div>
        ))}
      </dl>
    </SectionCard>
  );
}

const crumbIcons: Record<string, { icon: LucideIcon; tone: string }> = {
  screen: { icon: PanelsTopLeft, tone: "bg-info-soft text-info" },
  http: { icon: Globe, tone: "bg-success-soft text-success" },
  tap: { icon: MousePointerClick, tone: "bg-info-soft text-info" },
  lifecycle: { icon: Activity, tone: "bg-muted text-foreground" },
  network: { icon: Wifi, tone: "bg-muted text-muted-foreground" },
  log: { icon: ScrollText, tone: "bg-warning-soft text-warning" },
  step: { icon: Footprints, tone: "bg-muted text-foreground" },
  orientation: { icon: RotateCw, tone: "bg-muted text-muted-foreground" },
  device: { icon: BatteryLow, tone: "bg-warning-soft text-warning" },
};

/** Text colour of a breadcrumb's level; info and none stay quiet. */
const levelTone: Record<string, string> = { warning: "text-warning", error: "text-destructive", debug: "text-muted-foreground" };

/** Time from a step to the error: "−12.4s" under a minute, then "−58m 42s", then "−3h 5m". */
export function beforeError(step: IssueEvent["steps"][number], event: IssueEvent): string {
  if (!step.time || !event.time) return "";
  const s = (timestampDate(step.time).getTime() - timestampDate(event.time).getTime()) / 1000;
  const sign = s <= 0 ? "−" : "+";
  const a = Math.abs(s);
  if (a < 60) return `${sign}${a.toFixed(1)}s`;
  if (a < 3600) return `${sign}${Math.floor(a / 60)}m ${Math.floor(a % 60)}s`;
  return `${sign}${Math.floor(a / 3600)}h ${Math.floor((a % 3600) / 60)}m`;
}

/**
 * The steps before the error as a timeline, the error last: an icon per type, the step, and its time before the
 * error. A type filter and a search when there are more than a few; the last ten show until asked for all.
 */
export function Breadcrumbs({ event }: { event: IssueEvent }) {
  const [type, setType] = useState("");
  const [text, setText] = useState("");
  const [all, setAll] = useState(false);
  const steps = event.steps;
  const types = [...new Set(steps.map((s) => s.type))].sort();
  const needle = text.trim().toLowerCase();
  const matching = steps.filter((s) => (type === "" || s.type === type) && (needle === "" || s.text.toLowerCase().includes(needle)));
  const shown = all ? matching : matching.slice(-10);
  const head = event.exceptions[0];
  return (
    <SectionCard
      id="breadcrumbs"
      title="Breadcrumbs"
      meta={steps.length ? `${steps.length}` : undefined}
      tools={
        steps.length > 5 ? (
          <>
            <input
              aria-label="Search breadcrumbs"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Search"
              className="h-7 w-36 rounded-md border border-input bg-background px-2 text-xs"
            />
            <MenuSelect
              label="Breadcrumb type"
              labelStyle="hidden"
              value={type}
              onValueChange={setType}
              options={[{ value: "", label: "All types" }, ...types.map((t) => ({ value: t, label: t }))]}
              triggerClassName="h-7 min-w-28 text-xs"
            />
          </>
        ) : null
      }
    >
      {steps.length === 0 ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">The app recorded no breadcrumbs before this error.</p>
      ) : (
        <ol aria-label="Breadcrumbs, oldest first" className="text-sm">
          {matching.length > shown.length ? (
            <li className="border-b px-4 py-2">
              <button type="button" className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" onClick={() => setAll(true)}>
                Show {matching.length - shown.length} earlier
              </button>
            </li>
          ) : null}
          {shown.length === 0 ? <li className="px-4 py-3 text-muted-foreground">No breadcrumb matches.</li> : null}
          {shown.map((s, i) => {
            const c = crumbIcons[s.type] ?? crumbIcons.step!;
            const Icon = c.icon;
            return (
              <li key={i} className="grid grid-cols-[1.75rem_minmax(0,1fr)_4.5rem] sm:grid-cols-[1.75rem_6.5rem_minmax(0,1fr)_4rem_4.5rem] items-center gap-3 border-b px-4 py-2 last:border-b-0">
                <span aria-hidden className={`grid size-6 place-items-center rounded-md ${c.tone}`}>
                  <Icon className="size-3.5" />
                </span>
                <span className="hidden text-xs text-muted-foreground sm:block">
                  <DeviceText>{s.type}</DeviceText>
                </span>
                <DeviceText className="truncate font-mono text-xs">{s.text}</DeviceText>
                <span className={`hidden text-xs sm:block ${levelTone[s.level] ?? "text-muted-foreground"}`}>{s.level || "info"}</span>
                <span className="text-right font-mono text-xs text-muted-foreground tabular-nums">{beforeError(s, event)}</span>
              </li>
            );
          })}
          <li className="grid grid-cols-[1.75rem_minmax(0,1fr)_4.5rem] sm:grid-cols-[1.75rem_6.5rem_minmax(0,1fr)_4rem_4.5rem] items-center gap-3 bg-danger-soft/40 px-4 py-2">
            <span aria-hidden className="grid size-6 place-items-center rounded-md bg-danger-soft text-destructive">
              <CircleAlert className="size-3.5" />
            </span>
            <span className="hidden text-xs text-destructive sm:block">error</span>
            <DeviceText className="truncate font-mono text-xs">{head ? `${head.type}${head.message ? `: ${head.message}` : ""}` : "Error"}</DeviceText>
            <span className="hidden text-xs text-destructive sm:block">{event.handled ? "error" : "fatal"}</span>
            <span className="text-right font-mono text-xs text-muted-foreground">0.0s</span>
          </li>
        </ol>
      )}
    </SectionCard>
  );
}

/** Every tag of this event: the built-in ones (how, which code, where) and the app's own. */
export function eventTags(event: IssueEvent): { key: string; value: string }[] {
  const tags: { key: string; value: string }[] = [
    { key: "level", value: eventLevel(event) },
    { key: "handled", value: event.handled ? "yes" : "no" },
    { key: "mechanism", value: event.mechanism },
    { key: "release", value: event.appVersion },
    { key: "build", value: event.appBuild },
    { key: "channel", value: event.channel },
    { key: "platform", value: platformName(event.platform) },
    { key: "os.version", value: event.device.osVersion ?? "" },
    { key: "device", value: event.device.model ?? "" },
    { key: "device.manufacturer", value: event.device.manufacturer ?? "" },
    { key: "device.class", value: event.device.class ?? "" },
    { key: "country", value: event.country },
    { key: "update", value: event.updateId },
    { key: "verified", value: event.verified ? "yes" : "no" },
    { key: "sdk", value: event.sdk },
  ];
  for (const [k, v] of Object.entries(event.tags)) tags.push({ key: k, value: v });
  return tags.filter((t) => t.value);
}

/** The event's tags as key and value chips. */
export function EventTags({ event }: { event: IssueEvent }) {
  return (
    <SectionCard id="tags" title="Tags">
      <ul className="flex flex-wrap gap-2 px-4 py-3">
        {eventTags(event).map((t) => (
          <li key={t.key} className="inline-flex overflow-hidden rounded-md border text-xs">
            <span className="px-2 py-1 text-muted-foreground">
              <DeviceText>{t.key}</DeviceText>
            </span>
            <span className="bg-muted px-2 py-1 font-mono">
              <DeviceText>{t.value}</DeviceText>
            </span>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

/** Words for the context keys the SDKs send; others show as sent. */
const contextNames: Record<string, string> = {
  model: "Model",
  manufacturer: "Manufacturer",
  arch: "Architecture",
  osVersion: "OS version",
  foreground: "In foreground",
  uptimeMs: "Up for",
  memoryFreeBytes: "Free memory",
  storageFreeBytes: "Free storage",
  battery: "Battery (%)",
  charging: "Charging",
  network: "Network",
  orientation: "Orientation",
  compromised: "Rooted or jailbroken",
  osBuild: "OS build",
  kernelVersion: "Kernel",
  thermalState: "Thermal state",
  screenWidth: "Screen width (px)",
  screenHeight: "Screen height (px)",
  screenDensity: "Screen density",
  processorCount: "Processors",
  memoryTotalBytes: "Total memory",
  simulator: "Simulator",
  locale: "Locale",
  timezone: "Time zone",
  calendar: "Calendar",
  is24Hour: "24-hour clock",
  fontScale: "Font scale",
  boldText: "Bold text",
  reduceMotion: "Reduce motion",
  highContrast: "High contrast",
  invertColors: "Invert colours",
  screenReader: "Screen reader",
  name: "Name",
  identifier: "Identifier",
  startTime: "Started",
  memoryUsedBytes: "Memory used",
  theme: "Theme",
  version: "Version",
  engine: "Engine",
  engineVersion: "Engine version",
  mode: "Build mode",
};

/** Context values as people read them: true and false as yes and no, a start time as a date. */
function contextValue(key: string, value: string): string {
  if (value === "true") return "yes";
  if (value === "false") return "no";
  if (key === "startTime" && /^\d+$/.test(value)) return new Date(Number(value)).toISOString().replace("T", " ").slice(0, 19) + " UTC";
  if (key.endsWith("Bytes") && /^\d+$/.test(value)) return bytesText(Number(value));
  if (key === "uptimeMs" && /^\d+$/.test(value)) return durationText(Number(value));
  return value;
}

/** A byte count in binary units, e.g. "42.9 MiB". */
function bytesText(n: number): string {
  const units = ["bytes", "KiB", "MiB", "GiB", "TiB"];
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return i === 0 ? `${n} bytes` : `${n.toFixed(1)} ${units[i]}`;
}

/** Milliseconds as "5m 17s" or "2h 3m". */
function durationText(ms: number): string {
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
  return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
}

/** One context card: a title and its key-value rows, in words unless `raw` (feature flags show exactly what the app got). */
function ContextCard({ title, rows, raw = false }: { title: string; rows: [string, string][]; raw?: boolean }) {
  if (rows.length === 0) return null;
  return (
    <div className="rounded-lg border p-3">
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[13px]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{contextNames[k] ?? k}</dt>
            <dd className="min-w-0 text-right font-mono [overflow-wrap:anywhere]">
              <DeviceText>{raw ? v : contextValue(k, v)}</DeviceText>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * What the device and app reported with the event, one card per area: app and code, device, operating system,
 * culture, accessibility and runtime (each only when sent), state at the error, feature flags, and the installation.
 */
export function Contexts({ orgId, appId, event }: { orgId: string; appId: string; event: IssueEvent }) {
  const app: [string, string][] = (
    [
      ["Version", event.appVersion],
      ["Build", event.appBuild],
      ["Channel", event.channel],
      ["Update", event.updateId],
      ["Bundle", event.bundleSha256 ? `${event.bundleSha256.slice(0, 12)}…` : ""],
      ["Data revision", event.dataRevision],
    ] as [string, string][]
  ).filter(([, v]) => v);
  const group = (name: string): [string, string][] => Object.entries(event.contexts[name]?.values ?? {});
  return (
    <SectionCard id="contexts" title="Contexts">
      <div className="grid gap-3 px-4 py-3 md:grid-cols-2">
        <ContextCard title="App" rows={[...app, ...group("app")]} />
        <ContextCard title="Device" rows={Object.entries(event.device)} />
        <ContextCard title="Operating system" rows={group("os")} />
        <ContextCard title="Culture" rows={group("culture")} />
        <ContextCard title="Accessibility" rows={group("accessibility")} />
        <ContextCard title="Runtime" rows={group("runtime")} />
        <ContextCard title="State at the error" rows={Object.entries(event.state)} />
        <ContextCard title="Feature flags" rows={Object.entries(event.flags)} raw />
        <div className="rounded-lg border p-3 text-[13px]">
          <h3 className="mb-2 text-sm font-semibold">Installation</h3>
          {isShortId(event.installation) ? (
            <Link href={routes.appInstallation(orgId, appId, event.installation)} className="font-mono underline-offset-4 hover:underline">
              {event.installation}
            </Link>
          ) : (
            <span className="font-mono">{event.installation}</span>
          )}
          <div className="mt-1.5">{event.verified ? <Badge variant="success">Verified</Badge> : <Badge variant="neutral">Not verified</Badge>}</div>
          {event.userIdHash ? (
            <div className="mt-1.5 text-muted-foreground">
              User ID hash <span className="block font-mono break-all">{event.userIdHash}</span>
            </div>
          ) : null}
        </div>
      </div>
    </SectionCard>
  );
}

/** The SDK that sent the event. */
export function SdkSection({ event }: { event: IssueEvent }) {
  const [name, ...version] = event.sdk.split(" ");
  return (
    <SectionCard id="sdk" title="SDK">
      <dl className="grid grid-cols-2 gap-px bg-border">
        <div className="col-span-2 bg-card px-4 py-2.5 order-last">
          <dt className="text-xs text-muted-foreground">Integrations</dt>
          <dd className="mt-1 flex flex-wrap gap-1.5">
            {event.sdkIntegrations.length === 0 ? (
              <span className="text-sm text-muted-foreground">Not reported by this SDK version.</span>
            ) : (
              event.sdkIntegrations.map((n) => (
                <Badge key={n} variant="neutral" className="font-mono">
                  <DeviceText>{n}</DeviceText>
                </Badge>
              ))
            )}
          </dd>
        </div>
        <div className="bg-card px-4 py-2.5">
          <dt className="text-xs text-muted-foreground">Name</dt>
          <dd className="mt-0.5 font-mono text-[13px]">{name || "—"}</dd>
        </div>
        <div className="bg-card px-4 py-2.5">
          <dt className="text-xs text-muted-foreground">Version</dt>
          <dd className="mt-0.5 font-mono text-[13px]">{version.join(" ") || "—"}</dd>
        </div>
      </dl>
    </SectionCard>
  );
}

const hashNames: Record<string, string> = { app: "App stack", system: "System stack", value: "Message" };

/** How this event joined its issue: each grouping hash, the one that matched, and the lines it was computed from. */
export function GroupingSection({ event }: { event: IssueEvent }) {
  const g = event.grouping;
  if (!g) return null;
  return (
    <SectionCard id="grouping" title="Event grouping" meta="grouping version 1">
      <ul className="space-y-3 px-4 py-3">
        {g.hashes.map((h) => (
          <li key={h.kind} className="space-y-1.5">
            <div className="flex flex-wrap items-baseline gap-2 text-sm">
              {h.kind === g.used ? <Badge variant="success">Used</Badge> : <Badge variant="neutral">Not used</Badge>}
              <span className="font-medium">{hashNames[h.kind] ?? h.kind}</span>
              <span className="font-mono text-xs text-muted-foreground">{h.hash.slice(0, 12)}…</span>
            </div>
            {h.kind === g.used ? (
              <pre className="overflow-x-auto rounded-md border bg-background px-3 py-2 font-mono text-xs leading-5">
                <DeviceText>{h.lines.join("\n")}</DeviceText>
              </pre>
            ) : null}
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
