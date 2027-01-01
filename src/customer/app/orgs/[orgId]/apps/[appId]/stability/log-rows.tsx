"use client";

import type { LogRecord } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { formatDateTime } from "../../../../../dates";
import { routes } from "../../../../../routes";
import { DeviceText } from "./device-text";
import type { QueryKey } from "./issue-query";
import { isShortId, platformName } from "./issue-rules";

/** The keys the Logs query takes, in the order the search box offers them. Any other key is an attribute. */
export const logKeys: QueryKey[] = [
  {
    key: "severity",
    label: "Debug, info, warning or error",
    values: [
      { value: "error", label: "Error" },
      { value: "warning", label: "Warning" },
      { value: "info", label: "Info" },
      { value: "debug", label: "Debug" },
    ],
  },
  { key: "logger", label: "Logger name" },
  { key: "release", label: "App version" },
  { key: "build", label: "App build" },
  { key: "channel", label: "Release channel" },
  { key: "device", label: "Device model" },
  { key: "os", label: "OS version" },
  { key: "platform", label: "Android or iOS", values: [{ value: "android", label: "Android" }, { value: "ios", label: "iOS" }] },
  { key: "screen", label: "Screen on show" },
  { key: "session", label: "Session ID" },
  { key: "installation", label: "Installation short ID" },
];

const tone: Record<string, "danger" | "warning" | "info" | "neutral"> = { error: "danger", warning: "warning", info: "info", debug: "neutral" };

/** One log line: time, severity, logger and message, opening to its attributes and where it came from. */
function LogRow({ orgId, appId, log, onSession, compact }: { orgId: string; appId: string; log: LogRecord; onSession?: (id: string) => void; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const id = `log-${log.id}`;
  const at = formatDateTime(log.time);
  const facts: [string, React.ReactNode][] = [
    ...Object.entries(log.attributes).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]): [string, React.ReactNode] => [k, <DeviceText key={k}>{v}</DeviceText>]),
    [
      "Session",
      onSession ? (
        <button type="button" className="text-left font-mono break-all underline underline-offset-4" onClick={() => onSession(log.sessionId)}>
          {log.sessionId}
        </button>
      ) : (
        <Link className="font-mono break-all underline underline-offset-4" href={`${routes.appLogs(orgId, appId)}?q=${encodeURIComponent(`session:${log.sessionId}`)}`}>
          {log.sessionId}
        </Link>
      ),
    ],
    [
      "Installation",
      isShortId(log.installation) ? (
        <Link className="font-mono underline underline-offset-4" href={routes.appInstallation(orgId, appId, log.installation)}>
          {log.installation}
        </Link>
      ) : (
        log.installation
      ),
    ],
    ["Release", `${log.appVersion} (${log.appBuild})`],
    ...(log.channel ? [["Channel", log.channel] as [string, React.ReactNode]] : []),
    ...(log.screen ? [["Screen", <DeviceText key="screen">{log.screen}</DeviceText>] as [string, React.ReactNode]] : []),
    ["Device", [platformName(log.platform), log.device.model, log.device.osVersion ? `OS ${log.device.osVersion}` : ""].filter(Boolean).join(" · ")],
    ["SDK", log.sdk],
    ...(log.verified ? [] : [["Token", "Not verified"] as [string, React.ReactNode]]),
    ...(log.debug ? [["Build", "Debug"] as [string, React.ReactNode]] : []),
  ];
  return (
    <li className="border-t first:border-t-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={`grid w-full grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-2 px-4 py-2 text-left text-sm hover:bg-muted/40 ${compact ? "" : "sm:grid-cols-[1rem_10.5rem_4.5rem_minmax(0,1fr)]"}`}
      >
        <ChevronRight aria-hidden className={`mt-0.5 size-4 text-muted-foreground transition-transform ${open ? "rotate-90" : ""}`} />
        <time dateTime={at?.iso} className="font-mono text-xs leading-5 text-muted-foreground">
          {at?.text}
        </time>
        <span className={`col-start-2 ${compact ? "" : "sm:col-start-auto"}`}>
          <Badge variant={tone[log.severity] ?? "neutral"}>{log.severity}</Badge>
        </span>
        <span className={`col-start-2 min-w-0 ${compact ? "" : "sm:col-start-auto"} ${open ? "break-words whitespace-pre-wrap" : "line-clamp-1 break-all"}`}>
          {log.logger ? <span className="mr-2 font-mono text-xs text-muted-foreground">{log.logger}</span> : null}
          <DeviceText>{log.body}</DeviceText>
          {log.truncated ? <span className="ml-1 text-xs text-muted-foreground">(cut by the device)</span> : null}
        </span>
      </button>
      {open ? (
        <dl id={id} className={`grid gap-x-6 gap-y-1 border-t bg-muted/20 px-4 py-3 pl-10 text-sm ${compact ? "" : "sm:grid-cols-[minmax(8rem,auto)_minmax(0,1fr)]"}`}>
          {facts.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="min-w-0 break-words">{v}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </li>
  );
}

/**
 * Log lines, newest first, each opening to its details. onSession narrows the list to a session instead of linking to
 * Logs; compact keeps the stacked phone layout at every width, for narrow panels.
 */
export function LogRows({ orgId, appId, logs, onSession, label = "Logs", compact }: { orgId: string; appId: string; logs: LogRecord[]; onSession?: (id: string) => void; label?: string; compact?: boolean }) {
  return (
    <ul aria-label={label}>
      {logs.map((l) => (
        <LogRow key={l.id} orgId={orgId} appId={appId} log={l} onSession={onSession} compact={compact} />
      ))}
    </ul>
  );
}
