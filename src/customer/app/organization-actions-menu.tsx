"use client";

import { Role, type Organization } from "@patchpilot/api/customer";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@patchpilot/ui/components/dropdown-menu";
import { ArrowUpRight, MoreVertical, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { actionsMenu } from "./actions-menu-styles";

import { DeleteOrganizationDialog } from "./delete-organization-dialog";
import { canManage } from "./permissions";
import { RenameOrganizationDialog } from "./rename-organization-dialog";
import { routes } from "./routes";

/** The three-dot menu on an organization: View, Edit (owners and admins) and Delete (owners). The API enforces the roles. */
export function OrganizationActionsMenu({ org }: { org: Organization }) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const close = (open: boolean) => !open && setDialog(null);
  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          aria-label={`Actions for ${org.name}`}
          className={`relative z-10 ${actionsMenu.trigger}`}
        >
          <MoreVertical aria-hidden className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={actionsMenu.content}>
          <DropdownMenuItem asChild className={actionsMenu.item}>
            <Link href={routes.org(org.id)}>
              <ArrowUpRight aria-hidden />
              View
            </Link>
          </DropdownMenuItem>
          {canManage(org.myRole) ? (
            <DropdownMenuItem className={actionsMenu.item} onSelect={() => setDialog("edit")}>
              <Pencil aria-hidden />
              Edit
            </DropdownMenuItem>
          ) : null}
          {org.myRole === Role.OWNER ? (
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
      <RenameOrganizationDialog org={org} open={dialog === "edit"} onOpenChange={close} />
      <DeleteOrganizationDialog org={org} open={dialog === "delete"} onOpenChange={close} />
    </>
  );
}
