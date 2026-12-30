"use client";

import { Platform, type App } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Checkbox } from "@patchpilot/ui/components/checkbox";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { nameError } from "../../name-rule";
import { OrganizationDialog } from "../../organization-dialog";
import { platformLabel, storeIdError } from "./app-rules";

const allPlatforms = [Platform.ANDROID, Platform.IOS];

function storeIdsOf(app: App): Record<number, string> {
  return Object.fromEntries(app.platforms.map((p) => [p.platform, p.storeId]));
}

/**
 * The edit dialog (ADR-0040), opened by its caller: the app's name, each platform's store ID, and a platform the app
 * doesn't have yet. The slug stays (the CLI and links use it) and platforms can't be removed. Owners and admins; the
 * API enforces that.
 */
export function EditAppDialog({ orgId, app, open, onOpenChange: setOpen }: { orgId: string; app: App; open: boolean; onOpenChange: (open: boolean) => void }) {
  const client = useQueryClient();
  const [name, setName] = useState(app.name);
  const [storeIds, setStoreIds] = useState(() => storeIdsOf(app));
  const [adding, setAdding] = useState<Record<number, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const has = (p: Platform) => app.platforms.some((x) => x.platform === p);
  const chosen = allPlatforms.filter((p) => has(p) || adding[p]);
  const save = useMutation({
    mutationFn: () =>
      api.apps.updateApp({
        organizationId: orgId,
        appId: app.id,
        name: name.trim(),
        platforms: chosen.map((p) => ({ platform: p, storeId: (storeIds[p] ?? "").trim() })),
      }),
    onSuccess: () => {
      setOpen(false);
      void client.invalidateQueries({ queryKey: ["org", orgId] });
    },
  });
  return (
    <OrganizationDialog
      open={open}
      onOpenChange={(o) => {
        if (save.isPending) return;
        setOpen(o);
        setName(app.name);
        setStoreIds(storeIdsOf(app));
        setAdding({});
        setErrors({});
        save.reset();
      }}
      title={`Edit ${app.name}`}
      description={
        <>
          The slug <code className="font-mono text-xs">{app.slug}</code> stays the same, so the CLI and links keep working. Platforms can be added, not
          removed.
        </>
      }
    >
      <form
        className="space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const next: Record<string, string | undefined> = { name: nameError(name, "app") };
          for (const p of chosen) next[`store-${p}`] = storeIdError(storeIds[p] ?? "", p);
          setErrors(next);
          if (!Object.values(next).some(Boolean)) save.mutate();
        }}
      >
        <TextField label="App name" name="name" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
        {allPlatforms.map((p) => {
          const label = p === Platform.IOS ? "iOS bundle ID" : "Android application ID";
          return (
            <div key={p} className="space-y-2">
              {has(p) ? null : (
                <label className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm font-medium">
                  <Checkbox checked={!!adding[p]} onCheckedChange={(on) => setAdding({ ...adding, [p]: on === true })} />
                  Add {platformLabel(p)}
                </label>
              )}
              {has(p) || adding[p] ? (
                <TextField
                  label={label}
                  name={`store-${p}`}
                  value={storeIds[p] ?? ""}
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="com.example.app"
                  onChange={(e) => setStoreIds({ ...storeIds, [p]: e.target.value })}
                  error={errors[`store-${p}`]}
                />
              ) : null}
            </div>
          );
        })}
        {save.error ? (
          <p role="alert" className="text-sm text-destructive">
            {actionErrorMessage(save.error, { permission_denied: "Only owners and admins edit apps." })}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <button type="button" className={buttonClass.secondary} disabled={save.isPending} onClick={() => setOpen(false)}>
            Cancel
          </button>
          <button type="submit" className={buttonClass.primary} disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </OrganizationDialog>
  );
}
