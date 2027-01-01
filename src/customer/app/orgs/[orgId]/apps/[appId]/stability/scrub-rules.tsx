"use client";

import { Label } from "@patchpilot/ui/components/label";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Loading } from "@patchpilot/ui/page";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { orgKeys } from "../../../queries";
import { MonitoringLoadState } from "./monitoring-load-state";

/** The longest rules text the API keeps, in bytes. */
const maxRules = 4096;

const example = `# Hide order numbers wherever they appear
text: order-????-??
# Never keep this tag, attribute or extra key
key: email`;

/**
 * The app's scrubbing rules (ADR-0051 §8): one a line, checked by the API before they are saved and applied by ingest
 * to records that arrive afterwards, after the built-in redaction. Owners and admins edit them; everyone else reads them.
 */
export function ScrubRules({ orgId, appId, canEdit }: { orgId: string; appId: string; canEdit: boolean }) {
  const client = useQueryClient();
  const key = [...orgKeys.app(orgId, appId), "scrub-rules"] as const;
  const rules = useQuery({ queryKey: key, queryFn: () => api.monitoring.getScrubRules({ organizationId: orgId, appId }) });
  const [draft, setDraft] = useState<string | null>(null);
  const id = useId();
  const save = useMutation({
    mutationFn: (text: string) => api.monitoring.setScrubRules({ organizationId: orgId, appId, rules: text }),
    onSuccess: () => {
      setDraft(null);
      void client.invalidateQueries({ queryKey: key });
    },
  });
  if (rules.isPending) return <Loading label="Loading scrubbing rules…" shape="text" />;
  if (rules.isError) {
    return <MonitoringLoadState error={rules.error} what="the scrubbing rules" missing="App not found." onRetry={() => void rules.refetch()} retrying={rules.isFetching} />;
  }
  const text = draft ?? rules.data.rules;
  return (
    <form
      className="max-w-3xl space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(text);
      }}
    >
      <p className="text-sm text-muted-foreground">
        One rule a line. <code>text:</code> replaces what matches in messages, log bodies, tag, attribute and extra values, steps and span descriptions
        with <code>[filtered]</code>; <code>*</code> matches any text (at the end of a pattern, the rest of the word) and <code>?</code> one
        character. <code>key:</code> drops tags, attributes and
        extra data with that name. Rules apply to records that arrive after you save.
      </p>
      <Label htmlFor={id}>Rules</Label>
      <textarea
        id={id}
        value={text}
        onChange={(e) => setDraft(e.target.value)}
        readOnly={!canEdit}
        maxLength={maxRules}
        rows={6}
        spellCheck={false}
        placeholder={example}
        className="block w-full rounded-md border bg-background px-3 py-2 font-mono text-[13px] [font-variant-ligatures:none] shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />
      {canEdit ? (
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className={buttonClass.primary} disabled={save.isPending || draft === null}>
            Save rules
          </button>
          {draft !== null ? (
            <button type="button" className={buttonClass.secondary} onClick={() => setDraft(null)}>
              Discard changes
            </button>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Owners and admins change these rules.</p>
      )}
      {save.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {actionErrorMessage(save.error, {})}
        </p>
      ) : null}
    </form>
  );
}
