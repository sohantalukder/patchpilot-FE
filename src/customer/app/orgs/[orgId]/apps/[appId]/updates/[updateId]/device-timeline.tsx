"use client";

import { Dialog, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@patchpilot/ui/components/dialog";
import { Skeleton } from "@patchpilot/ui/components/skeleton";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";

import { actionErrorMessage } from "../../../../../../action-error";
import { formatDateTime } from "../../../../../../dates";
import { deleteInstallationData, getInstallationTimeline, orgKeys } from "../../../../queries";
import { CopyId } from "../../copy-id";
import { deviceLabel, eventLabel, runtimeLabel } from "./problem-rules";

/**
 * One installation's history in a dialog: every event in the plan's window (at most 90 days), newest first, with its
 * build and channel. Owners and admins can delete the installation's data; the totals are then recomputed.
 */
export function DeviceTimeline({ orgId, appId, updateId, installationId, canDelete, onClose }: {
  orgId: string;
  appId: string;
  updateId: string;
  installationId: string;
  canDelete: boolean;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const q = useQuery({ queryKey: orgKeys.installation(orgId, appId, installationId), queryFn: () => getInstallationTimeline(orgId, appId, installationId) });
  const del = useMutation({
    mutationFn: () => deleteInstallationData(orgId, appId, installationId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: orgKeys.updateProblems(orgId, appId, updateId) });
      onClose();
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && !del.isPending && onClose()}>
      <DialogPortal>
        <DialogOverlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
        <DialogContent className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-xl border bg-popover p-6 text-popover-foreground shadow-lg">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <DialogTitle className="text-base font-semibold">Installation history</DialogTitle>
              <DialogDescription className="break-all font-mono text-xs text-muted-foreground">{installationId}</DialogDescription>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <CopyId id={installationId} what="installation" />
              <button type="button" onClick={onClose} aria-label="Close" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                <X aria-hidden className="size-4" />
              </button>
            </div>
          </div>

          <div className="min-h-0 overflow-y-auto">
            {q.isPending ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : q.isError ? (
              <p role="alert" className="text-sm text-destructive">
                {actionErrorMessage(q.error)}
              </p>
            ) : (
              <>
                <ol className="divide-y rounded-lg border">
                  {q.data.events.map((e, i) => {
                    const at = formatDateTime(e.time);
                    const bad = e.type === "update_download_failed" || e.type === "update_rolled_back";
                    return (
                      <li key={i} className="flex gap-3 px-3 py-2.5 text-sm">
                        <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${bad ? "bg-destructive" : "bg-muted-foreground/40"}`} />
                        <span className="min-w-0 flex-1">
                          <span className={bad ? "font-medium" : undefined}>{eventLabel(e)}</span>
                          <span className="block text-xs text-muted-foreground">
                            {deviceLabel(e.platform, e.osVersion)} · {runtimeLabel(q.data.runtimes, e.runtimeId)} · {e.channel}
                            {e.sdkVersion ? ` · SDK ${e.sdkVersion}` : ""}
                          </span>
                        </span>
                        {at ? (
                          <time dateTime={at.iso} className="shrink-0 text-xs text-muted-foreground tabular-nums">
                            {at.text}
                          </time>
                        ) : null}
                      </li>
                    );
                  })}
                </ol>
                <p className="mt-2 text-xs text-muted-foreground">
                  {q.data.truncated ? "The newest 500 events. " : ""}Times are what the device reported. Covers the last {q.data.windowDays} days.
                </p>
              </>
            )}
          </div>

          {canDelete ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <p className="text-xs text-muted-foreground">Asked to forget this device? Delete its reports; the charts are recomputed.</p>
              <ConfirmButton label="Delete data" confirmLabel="Delete this installation's data" onConfirm={() => del.mutate()} pending={del.isPending} />
              {del.isError ? (
                <p role="alert" className="w-full text-sm text-destructive">
                  {actionErrorMessage(del.error)}
                </p>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}
