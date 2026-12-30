"use client";

import type { App } from "@patchpilot/api/customer";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@patchpilot/ui/components/dropdown-menu";
import { ArrowUpRight, MoreVertical, Pencil, Trash2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { actionsMenu } from "../../actions-menu-styles";

import { routes } from "../../routes";
import { DeleteAppDialog } from "./delete-app-dialog";
import { EditAppDialog } from "./edit-app-dialog";

/**
 * The three-dot menu on an app: View (left out on the app's own page, which passes where to go next as `open`), Edit
 * (owners and admins) and Delete (owners). The API enforces the roles.
 */
export function AppActionsMenu({
  orgId,
  app,
  canEdit,
  canDelete,
  onAppPage = false,
  open,
  onDeleted,
}: {
  orgId: string;
  app: App;
  canEdit: boolean;
  canDelete: boolean;
  onAppPage?: boolean;
  /** The app page's main way on: Open Data, or Deploy an update for React Native. */
  open?: { href: string; label: string; icon: LucideIcon };
  onDeleted?: () => void;
}) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const close = (open: boolean) => !open && setDialog(null);
  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          aria-label={`Actions for ${app.name}`}
          className={actionsMenu.trigger}
        >
          <MoreVertical aria-hidden className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={actionsMenu.content}>
          {open ? (
            <DropdownMenuItem asChild className={actionsMenu.item}>
              <Link href={open.href}>
                <open.icon aria-hidden />
                {open.label}
              </Link>
            </DropdownMenuItem>
          ) : null}
          {onAppPage ? null : (
            <DropdownMenuItem asChild className={actionsMenu.item}>
              <Link href={routes.app(orgId, app.id)}>
                <ArrowUpRight aria-hidden />
                View
              </Link>
            </DropdownMenuItem>
          )}
          {canEdit ? (
            <DropdownMenuItem className={actionsMenu.item} onSelect={() => setDialog("edit")}>
              <Pencil aria-hidden />
              Edit
            </DropdownMenuItem>
          ) : null}
          {canDelete ? (
            <>
              <DropdownMenuSeparator className={actionsMenu.separator} />
              <DropdownMenuItem variant="destructive" className={actionsMenu.item} onSelect={() => setDialog("delete")}>
                <Trash2 aria-hidden />
                Delete
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {canEdit ? <EditAppDialog orgId={orgId} app={app} open={dialog === "edit"} onOpenChange={close} /> : null}
      {canDelete ? <DeleteAppDialog orgId={orgId} app={app} open={dialog === "delete"} onOpenChange={close} onDeleted={onDeleted} /> : null}
    </>
  );
}
