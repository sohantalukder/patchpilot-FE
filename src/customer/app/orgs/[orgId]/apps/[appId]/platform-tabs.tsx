"use client";

import type { Platform } from "@patchpilot/api/customer";
import { useState, type KeyboardEvent, type ReactNode } from "react";

import { platformLabel } from "../../app-rules";

/** One tab per platform (arrow keys move between them); a single platform shows its panel without tabs. */
export function PlatformTabs({ platforms, id, children }: { platforms: Platform[]; id: string; children: (platform: Platform) => ReactNode }) {
  const [platform, setPlatform] = useState(platforms[0]!);
  const tabId = (p: Platform) => `${id}-${p}`;

  function onKey(event: KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = platforms[(platforms.indexOf(platform) + step + platforms.length) % platforms.length]!;
    setPlatform(next);
    document.getElementById(tabId(next))?.focus();
  }

  if (platforms.length < 2) return <>{children(platform)}</>;
  return (
    <div className="space-y-4 text-left">
      <div role="tablist" aria-label="Platform" onKeyDown={onKey} className="flex gap-1 border-b">
        {platforms.map((p) => (
          <button
            key={p}
            id={tabId(p)}
            type="button"
            role="tab"
            aria-selected={platform === p}
            aria-controls={`${tabId(p)}-panel`}
            tabIndex={platform === p ? 0 : -1}
            onClick={() => setPlatform(p)}
            className={`-mb-px h-10 cursor-pointer border-b-2 px-3 text-sm font-medium ${platform === p ? "border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {platformLabel(p)}
          </button>
        ))}
      </div>
      <div id={`${tabId(platform)}-panel`} role="tabpanel" aria-labelledby={tabId(platform)}>
        {children(platform)}
      </div>
    </div>
  );
}
