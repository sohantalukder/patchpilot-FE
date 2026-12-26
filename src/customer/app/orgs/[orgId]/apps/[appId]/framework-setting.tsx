"use client";

import type { App } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { SelectField } from "@patchpilot/ui/select-field";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { actionErrorMessage } from "../../../../action-error";
import { api } from "../../../../api";
import { frameworkLabel, frameworks } from "../../../../framework";
import { orgKeys } from "../../queries";

/**
 * The app's framework, which decides whether it has code pages. Owners and admins change it (audited by the API); the
 * API keeps an app React Native once it has runtimes or updates.
 */
export function FrameworkSetting({ orgId, app, canEdit }: { orgId: string; app: App; canEdit: boolean }) {
  const client = useQueryClient();
  const [value, setValue] = useState(String(app.framework || frameworks[0]!.value));
  const save = useMutation({
    mutationFn: () => api.apps.setAppFramework({ organizationId: orgId, appId: app.id, framework: Number(value) }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: orgKeys.app(orgId, app.id) });
      void client.invalidateQueries({ queryKey: orgKeys.apps(orgId) });
    },
  });
  if (!canEdit) return <p className="text-sm">{frameworkLabel(app.framework)}</p>;
  const current = String(app.framework || frameworks[0]!.value);
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <SelectField
        label="Framework"
        className="w-full max-w-xs"
        value={value}
        onValueChange={setValue}
        options={frameworks.map((f) => ({ value: String(f.value), label: f.label }))}
      />
      <button type="submit" className={buttonClass.secondary} disabled={save.isPending || value === current}>
        {save.isPending ? "Saving…" : "Save"}
      </button>
      {save.isError ? (
        <p role="alert" className="w-full text-sm text-destructive">
          {actionErrorMessage(save.error, {
            permission_denied: "Only owners and admins change the framework.",
            failed_precondition: "This app already has runtimes or updates, so it stays React Native.",
          })}
        </p>
      ) : null}
    </form>
  );
}
