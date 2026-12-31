"use client";

import { timestampDate } from "@bufbuild/protobuf/wkt";
import type { IssueEvent } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { MenuSelect } from "@patchpilot/ui/menu-select";
import { DetailList, panelClass } from "@patchpilot/ui/page";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { formatDateTime } from "../../../../../../../dates";
import { routes } from "../../../../../../../routes";
import { DeviceText } from "../../device-text";
import { isShortId, platformName } from "../../issue-rules";

const mono = (text: string) => <DeviceText className="font-mono text-[13px] break-all">{text}</DeviceText>;

/** A map the device sent (device, state, tags, flags) as label/value rows, keys and values both plain text. */
function MapList({ title, values }: { title: string; values: Record<string, string> }) {
  const keys = Object.keys(values).sort();
  if (keys.length === 0) return null;
  return <DetailList title={title} items={keys.map((k) => ({ label: k, value: mono(values[k]!) }))} />;
}

/** A step's local time of day, to the second. */
function stepTime(ts: IssueEvent["time"]) {
  return ts ? { iso: timestampDate(ts).toISOString(), text: timestampDate(ts).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" }) } : undefined;
}

/** The steps before the error, newest last, with a type filter and a text search when there are more than a few. */
function StepList({ steps }: { steps: IssueEvent["steps"] }) {
  const [type, setType] = useState("");
  const [text, setText] = useState("");
  const types = [...new Set(steps.map((s) => s.type))].sort();
  const needle = text.trim().toLowerCase();
  const shown = steps.filter((s) => (type === "" || s.type === type) && (needle === "" || s.text.toLowerCase().includes(needle)));
  return (
    <div className={panelClass}>
      <div className="flex flex-wrap items-center gap-2 border-b px-5 py-3">
        <h3 className="mr-auto text-sm font-semibold">Steps before the error</h3>
        {steps.length > 5 ? (
          <>
            <MenuSelect
              label="Step type"
              labelStyle="hidden"
              value={type}
              onValueChange={setType}
              options={[{ value: "", label: "All types" }, ...types.map((t) => ({ value: t, label: t }))]}
              triggerClassName="h-8 min-w-28 text-xs"
            />
            <input
              aria-label="Search steps"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Search"
              className="h-8 w-28 rounded-md border border-input bg-background px-2 text-xs"
            />
          </>
        ) : null}
      </div>
      {steps.length === 0 ? (
        <p className="px-5 py-3 text-sm text-muted-foreground">The app recorded no steps.</p>
      ) : shown.length === 0 ? (
        <p className="px-5 py-3 text-sm text-muted-foreground">No step matches.</p>
      ) : (
        <ol className="divide-y text-sm">
          {shown.map((s, i) => {
            const t = stepTime(s.time);
            return (
              <li key={i} className="grid grid-cols-[auto_1fr] gap-x-3 px-5 py-2">
                <span className="font-mono text-xs text-muted-foreground tabular-nums">{t ? <time dateTime={t.iso}>{t.text}</time> : null}</span>
                <span className="min-w-0">
                  <Badge variant="neutral" className="mr-2">
                    <DeviceText>{s.type}</DeviceText>
                  </Badge>
                  <DeviceText className="break-words">{s.text}</DeviceText>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

/**
 * The right-hand column of an issue's event: the steps before the error, then the code that ran, the installation,
 * and what the device and app reported. The installation links to Sessions and devices only when it is a short ID.
 */
export function EventFacts({ orgId, appId, event }: { orgId: string; appId: string; event: IssueEvent }) {
  const at = formatDateTime(event.time);
  const installation: ReactNode = isShortId(event.installation) ? (
    <Link href={routes.appInstallation(orgId, appId, event.installation)} className="font-mono text-[13px] underline-offset-4 hover:underline">
      {event.installation}
    </Link>
  ) : (
    mono(event.installation)
  );
  const optional = (label: string, value: string) => (value ? [{ label, value: mono(value) }] : []);

  return (
    <div className="space-y-4">
      <StepList steps={event.steps} />

      <DetailList
        title="Event"
        items={[
          { label: "Time", value: at ? <time dateTime={at.iso}>{at.text}</time> : "—" },
          { label: "Platform", value: platformName(event.platform) },
          { label: "Installation", value: installation },
          { label: "Installation token", value: event.verified ? <Badge variant="success">Verified</Badge> : <Badge variant="neutral">Not verified</Badge> },
          { label: "Caught", value: <>{event.handled ? "Handled" : "Unhandled"}{event.mechanism ? <> · {mono(event.mechanism)}</> : null}</> },
          ...(event.launchCrash ? [{ label: "Launch", value: <Badge variant="danger">Crashed on launch</Badge> }] : []),
          ...optional("App version", event.appVersion),
          ...optional("Build", event.appBuild),
          ...optional("Update", event.updateId),
          ...optional("Channel", event.channel),
          ...optional("SDK", event.sdk),
          ...optional("Data revision", event.dataRevision),
          ...(event.userIdHash ? [{ label: "User ID hash", value: mono(event.userIdHash) }] : []),
        ]}
      />
      <MapList title="Device" values={event.device} />
      <MapList title="App state" values={event.state} />
      <MapList title="Tags" values={event.tags} />
      <MapList title="Flags" values={event.flags} />
    </div>
  );
}
