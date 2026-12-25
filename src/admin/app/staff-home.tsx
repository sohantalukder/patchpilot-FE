"use client";

import { StaffRole } from "@patchpilot/api/admin";
import { Badge } from "@patchpilot/ui/components/badge";
import { EmptyState, PageHeader, Section, panelClass } from "@patchpilot/ui/page";
import { ChevronRight, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { PlatformUsage } from "./platform-usage";
import { useMe } from "./session";
import { staffRoleLabel } from "./staff-role-label";

/** Staff roles that may read platform totals; the API decides, this only hides the section. */
const platformReaders = [StaffRole.OPERATIONS, StaffRole.SECURITY, StaffRole.STAFF_ADMIN];

/** Staff landing page: the caller's roles, platform totals for operations staff, and staff management for staff admins. */
export function StaffHome() {
  const me = useMe();
  const roles = me?.roles ?? [];
  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        description={
          roles.length > 0 ? (
            <span className="inline-flex flex-wrap items-center gap-1.5">
              Your roles:
              {roles.map((r) => (
                <Badge key={r} variant="neutral">
                  {staffRoleLabel(r)}
                </Badge>
              ))}
            </span>
          ) : undefined
        }
      />
      {roles.length === 0 ? (
        <EmptyState title="Nothing to do here yet.">
          You have no staff roles yet, so there&apos;s nothing you can do here. Ask a staff admin to grant you the role your work needs.
        </EmptyState>
      ) : null}
      {roles.some((r) => platformReaders.includes(r)) ? <PlatformUsage /> : null}
      {roles.includes(StaffRole.STAFF_ADMIN) ? (
        <Section id="manage" title="Manage">
          <Link
            href="/staff"
            className={`group flex items-center gap-3 p-4 transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${panelClass}`}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
              <ShieldCheck className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">Staff roles</span>
              <span className="block text-sm text-muted-foreground">Grant and revoke roles for other staff.</span>
            </span>
            <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </Section>
      ) : null}
    </div>
  );
}
