"use client";

import { Role, type Organization } from "@patchpilot/api/customer";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@patchpilot/ui/components/dropdown-menu";
import { Eye, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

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
          className="relative z-10 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-accent"
        >
          <MoreHorizontal aria-hidden className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem asChild>
            <Link href={routes.org(org.id)}>
              <Eye aria-hidden />
              View
            </Link>
          </DropdownMenuItem>
          {canManage(org.myRole) ? (
            <DropdownMenuItem onSelect={() => setDialog("edit")}>
              <Pencil aria-hidden />
              Edit
            </DropdownMenuItem>
          ) : null}
          {org.myRole === Role.OWNER ? (
            <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
              <Trash2 aria-hidden />
              Delete
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <RenameOrganizationDialog org={org} open={dialog === "edit"} onOpenChange={close} />
      <DeleteOrganizationDialog org={org} open={dialog === "delete"} onOpenChange={close} />
    </>
  );
}
