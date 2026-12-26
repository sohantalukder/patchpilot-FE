"use client";

import { Platform, type App } from "@patchpilot/api/customer";
import { useState, type KeyboardEvent } from "react";

import { platformLabel } from "../../app-rules";
import { CliCommand } from "./cli-command";
import { dataSetupSteps } from "./data-setup-rules";

/** The CLI steps for a non-React Native app, one tab per platform the app is registered for. */
export function DataSetup({ app }: { app: Pick<App, "framework" | "platforms" | "slug"> }) {
  const platforms = app.platforms.length > 0 ? app.platforms.map((p) => p.platform) : [Platform.ANDROID, Platform.IOS];
  const [platform, setPlatform] = useState(platforms[0]!);
  const id = (p: Platform) => `data-setup-${p}`;

  function onKey(event: KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = platforms[(platforms.indexOf(platform) + step + platforms.length) % platforms.length]!;
    setPlatform(next);
    document.getElementById(id(next))?.focus();
  }

  return (
    <div className="space-y-4 text-left">
      {platforms.length > 1 ? (
        <div role="tablist" aria-label="Platform" onKeyDown={onKey} className="flex gap-1 border-b">
          {platforms.map((p) => (
            <button
              key={p}
              id={id(p)}
              type="button"
              role="tab"
              aria-selected={platform === p}
              aria-controls={`${id(p)}-panel`}
              tabIndex={platform === p ? 0 : -1}
              onClick={() => setPlatform(p)}
              className={`-mb-px h-10 cursor-pointer border-b-2 px-3 text-sm font-medium ${platform === p ? "border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            >
              {platformLabel(p)}
            </button>
          ))}
        </div>
      ) : null}
      <ol id={`${id(platform)}-panel`} role={platforms.length > 1 ? "tabpanel" : undefined} aria-labelledby={platforms.length > 1 ? id(platform) : undefined} className="space-y-5">
        {dataSetupSteps(app.framework, platform, app.slug).map((s, i) => (
          <li key={s.title} className="space-y-2">
            <p className="text-sm font-medium">
              <span className="mr-2 text-muted-foreground tabular-nums">{i + 1}.</span>
              {s.title}
            </p>
            {s.note ? <p className="text-sm text-muted-foreground">{s.note}</p> : null}
            <CliCommand command={s.command} />
          </li>
        ))}
      </ol>
    </div>
  );
}
