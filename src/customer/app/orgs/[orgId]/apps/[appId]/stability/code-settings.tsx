"use client";

import type { CodeSettingsData } from "@patchpilot/api/customer";
import { Label } from "@patchpilot/ui/components/label";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Loading } from "@patchpilot/ui/page";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { orgKeys } from "../../../queries";
import { MonitoringLoadState } from "./monitoring-load-state";

/** The query key of an app's code settings, shared with the issue page. */
export const codeSettingsKey = (orgId: string, appId: string) => [...orgKeys.app(orgId, appId), "code-settings"] as const;

/** An app's code settings, for the issue page's links and the settings editor. */
export function useCodeSettings(orgId: string, appId: string) {
  return useQuery({ queryKey: codeSettingsKey(orgId, appId), queryFn: () => api.monitoring.getCodeSettings({ organizationId: orgId, appId }) });
}

type Draft = Pick<CodeSettingsData, "codeMappings" | "ownershipRules" | "trackers" | "autoAssign">;

const textareaClass =
  "block w-full rounded-md border bg-background px-3 py-2 font-mono text-[13px] [font-variant-ligatures:none] shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

const fields = [
  {
    key: "codeMappings",
    label: "Code mappings",
    max: 4096,
    rows: 3,
    placeholder: "# stack path prefix => repository branch [path in the repository]\nlib/ => https://github.com/acme/shop main",
    help: "Link in-app frames to your repository: a frame whose file starts with the prefix opens at its line. The optional path is where the prefix is in the repository.",
  },
  {
    key: "ownershipRules",
    label: "Ownership rules",
    max: 4096,
    rows: 4,
    placeholder: "path:lib/checkout/** dana@acme.example\ntype:Socket* sam@acme.example",
    help: "Name a member for errors whose top in-app frame is under a path (** any folders, * within one) or whose type matches. The last matching rule wins; each email must be a member's.",
  },
  {
    key: "trackers",
    label: "Trackers",
    max: 1024,
    rows: 2,
    placeholder: "github https://github.com/acme/shop\njira https://acme.atlassian.net 10000 10001",
    help: "Up to 3 places to create issues from an issue page, with a prefilled link: github or gitlab with the repository URL, or jira with the site URL, project ID and issue type ID.",
  },
] as const;

/**
 * An app's code links (ADR-0052): code mappings, ownership rules with auto-assign, and tracker targets, one rule a line,
 * checked by the API before they are saved. Owners and admins edit them; everyone else reads them.
 */
export function CodeSettings({ orgId, appId, canEdit }: { orgId: string; appId: string; canEdit: boolean }) {
  const client = useQueryClient();
  const settings = useCodeSettings(orgId, appId);
  const [draft, setDraft] = useState<Draft | null>(null);
  const id = useId();
  const save = useMutation({
    mutationFn: (d: Draft) => api.monitoring.setCodeSettings({ organizationId: orgId, appId, ...d }),
    onSuccess: (data) => {
      setDraft(null);
      client.setQueryData(codeSettingsKey(orgId, appId), data);
    },
  });
  if (settings.isPending) return <Loading label="Loading code links…" shape="text" />;
  if (settings.isError) {
    return <MonitoringLoadState error={settings.error} what="the code links" missing="App not found." onRetry={() => void settings.refetch()} retrying={settings.isFetching} />;
  }
  const saved = settings.data;
  const value: Draft = draft ?? { codeMappings: saved.codeMappings, ownershipRules: saved.ownershipRules, trackers: saved.trackers, autoAssign: saved.autoAssign };
  const change = (patch: Partial<Draft>) => setDraft({ ...value, ...patch });
  return (
    <form
      className="max-w-3xl space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(value);
      }}
    >
      {fields.map((f) => (
        <div key={f.key} className="space-y-2">
          <Label htmlFor={`${id}-${f.key}`}>{f.label}</Label>
          <p id={`${id}-${f.key}-help`} className="text-sm text-muted-foreground">
            {f.help}
          </p>
          <textarea
            id={`${id}-${f.key}`}
            aria-describedby={`${id}-${f.key}-help`}
            value={value[f.key]}
            onChange={(e) => change({ [f.key]: e.target.value })}
            readOnly={!canEdit}
            maxLength={f.max}
            rows={f.rows}
            spellCheck={false}
            placeholder={f.placeholder}
            className={textareaClass}
          />
        </div>
      ))}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-primary" checked={value.autoAssign} disabled={!canEdit} onChange={(e) => change({ autoAssign: e.target.checked })} />
        Assign new issues to their owner
      </label>
      {canEdit ? (
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className={buttonClass.primary} disabled={save.isPending || draft === null}>
            Save code links
          </button>
          {draft !== null ? (
            <button type="button" className={buttonClass.secondary} onClick={() => setDraft(null)}>
              Discard changes
            </button>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Owners and admins change these settings.</p>
      )}
      {save.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {actionErrorMessage(save.error, {})}
        </p>
      ) : null}
    </form>
  );
}
