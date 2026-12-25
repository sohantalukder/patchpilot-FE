"use client";

import { Label } from "@patchpilot/ui/components/label";
import { SelectField } from "@patchpilot/ui/select-field";
import { TextField } from "@patchpilot/ui/text-field";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import { listStyle } from "../../../../../list-styles";
import { DataTable, Td, Th, Tr } from "../data-table";
import { evaluate, type Flag, type FlagContext } from "./flag-eval";
import { flagsJson, type FlagDraft } from "./flag-model";

type Props = { appId: string; flags: FlagDraft[]; valid: boolean };

/** Parses "name=value" lines into attributes; lines without "=" are skipped. */
function attributes(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const at = line.indexOf("=");
    if (at > 0) out[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return out;
}

/** "Who gets what": evaluates the flags for one sample device exactly as the SDKs do, on this page only. */
export function FlagPreview({ appId, flags, valid }: Props) {
  const id = useId();
  const [platform, setPlatform] = useState("android");
  const [channel, setChannel] = useState("production");
  const [appVersion, setAppVersion] = useState("1.0.0");
  const [installationId, setInstallationId] = useState("sample-device-1");
  const [attrs, setAttrs] = useState("");
  const ctx: FlagContext = { appId, platform, channel: channel.trim(), appVersion: appVersion.trim(), installationId, attributes: attributes(attrs) };
  const text = valid ? flagsJson(flags) : "";
  const results = useQuery({
    queryKey: ["flag-preview", text, ctx],
    queryFn: () => Promise.all((JSON.parse(text) as Flag[]).map(async (f) => ({ key: f.key, ...(await evaluate(f, ctx)) }))),
    enabled: valid && flags.length > 0,
    // Keep the last answer on screen while the next one is worked out, so the table doesn't flicker as people type.
    placeholderData: (previous) => previous,
  });

  return (
    <div className={`${listStyle.panel} space-y-5`}>
      <div className="flex flex-wrap items-start gap-4">
        <SelectField
          className="w-full sm:w-36"
          label="Platform"
          value={platform}
          onValueChange={setPlatform}
          options={[
            { value: "android", label: "Android" },
            { value: "ios", label: "iOS" },
          ]}
        />
        <TextField className="w-full sm:w-40" label="Channel" value={channel} onChange={(e) => setChannel(e.target.value)} autoComplete="off" spellCheck={false} />
        <TextField className="w-full sm:w-32" label="App version" value={appVersion} onChange={(e) => setAppVersion(e.target.value)} autoComplete="off" spellCheck={false} />
        <TextField className="w-full sm:w-48" label="Installation" value={installationId} onChange={(e) => setInstallationId(e.target.value)} autoComplete="off" spellCheck={false} hint="Any text; it picks the split bucket." />
        <div className="w-full sm:w-56">
          <Label htmlFor={`${id}-attrs`}>Attributes</Label>
          <textarea
            id={`${id}-attrs`}
            value={attrs}
            onChange={(e) => setAttrs(e.target.value)}
            rows={2}
            spellCheck={false}
            placeholder="tier=gold"
            aria-describedby={`${id}-attrs-note`}
            className="mt-2 block w-full rounded-md border bg-background px-3 py-2 font-mono text-[13px] shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          />
          <p id={`${id}-attrs-note`} className="mt-1.5 text-sm text-muted-foreground">
            One name=value per line.
          </p>
        </div>
      </div>
      {flags.length === 0 ? (
        <p className="text-sm text-muted-foreground">Add a flag to see what this device would get.</p>
      ) : !valid ? (
        <p className="text-sm text-warning">Fix the flags above to see what this device would get.</p>
      ) : results.data ? (
        <DataTable
          minWidth="28rem"
          head={
            <>
              <Th>Flag</Th>
              <Th>Serves</Th>
              <Th>Because</Th>
            </>
          }
        >
          {results.data.map((r) => (
            <Tr key={r.key}>
              <Td className="font-mono text-[13px]">{r.key}</Td>
              <Td className="font-medium">{r.variant}</Td>
              <Td className="text-muted-foreground">
                {r.rule === undefined ? "No rule matches: the default" : `Rule ${r.rule + 1} matches`}
                {r.bucket === undefined ? "" : ` (bucket ${r.bucket} of 10,000)`}
              </Td>
            </Tr>
          ))}
        </DataTable>
      ) : (
        <p className="text-sm text-muted-foreground">Working it out…</p>
      )}
    </div>
  );
}
