import type { Platform } from "@patchpilot/api/customer";

import { CliCommand } from "../cli-command";
import { PlatformTabs } from "../platform-tabs";
import { storeCliSteps } from "./store-cli";

/** The CLI's store commands, one tab per platform, and how production approvals reach the CLI. */
export function StoreSetup({ platforms }: { platforms: Platform[] }) {
  return (
    <div className="space-y-5 text-left">
      <PlatformTabs platforms={platforms} id="store-setup">
        {(platform) => (
          <ol className="space-y-5">
            {storeCliSteps(platform).map((s, i) => (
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
        )}
      </PlatformTabs>
      <p className="max-w-prose text-sm text-muted-foreground">
        The key stays on your machine or CI and is never sent to PatchPilot. When a production step needs a second member&apos;s approval, the command prints the
        request and exits with code 3. Once someone approves it on this page, run the same command again with <code className="font-mono text-[13px]">--request &lt;id&gt;</code>.
      </p>
    </div>
  );
}
