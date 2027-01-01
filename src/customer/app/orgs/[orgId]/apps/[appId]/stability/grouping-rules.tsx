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
const maxRules = 8192;

const example = `# Group every timeout as one issue
type:*Timeout* -> timeouts
# Count frames from your own modules as your code, a vendored library's as not
module:com.example.* +app
file:*/vendor/* -app`;

/**
 * The app's grouping rules: one a line, checked by the API before they are saved and applied to errors that arrive
 * afterwards. Owners and admins edit them; everyone else reads them.
 */
export function GroupingRules({ orgId, appId, canEdit }: { orgId: string; appId: string; canEdit: boolean }) {
  const client = useQueryClient();
  const key = [...orgKeys.issues(orgId, appId), "grouping-rules"] as const;
  const rules = useQuery({ queryKey: key, queryFn: () => api.monitoring.getGroupingRules({ organizationId: orgId, appId }) });
  const [draft, setDraft] = useState<string | null>(null);
  const id = useId();
  const save = useMutation({
    mutationFn: (text: string) => api.monitoring.setGroupingRules({ organizationId: orgId, appId, rules: text }),
    onSuccess: () => {
      setDraft(null);
      void client.invalidateQueries({ queryKey: key });
    },
  });
  if (rules.isPending) return <Loading label="Loading grouping rules…" shape="text" />;
  if (rules.isError) {
    return <MonitoringLoadState error={rules.error} what="the grouping rules" missing="App not found." onRetry={() => void rules.refetch()} retrying={rules.isFetching} />;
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
        One rule a line, in order. <code>type:</code> and <code>message:</code> with <code>-&gt; name</code> give matching errors their own grouping;{" "}
        <code>module:</code>, <code>function:</code> and <code>file:</code> with <code>+app</code> or <code>-app</code> say whose code a frame is.{" "}
        <code>*</code> matches any text. Rules apply to errors that arrive after you save; an error that sets its own fingerprint keeps it.
      </p>
      <Label htmlFor={id}>Rules</Label>
      <textarea
        id={id}
        value={text}
        onChange={(e) => setDraft(e.target.value)}
        readOnly={!canEdit}
        maxLength={maxRules}
        rows={8}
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
