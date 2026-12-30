"use client";

import { Role } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { PageHeader } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { canManage, canManageBilling, canReadBilling } from "../../permissions";
import { roleLabel } from "../../role-label";
import { AppsSection } from "./apps-section";
import { HoldBanner } from "./hold-banner";
import { OrgPage } from "./org-page";
import { getUsage, listApps, listMembers, orgKeys } from "./queries";
import { SilentAppsBanner } from "./silent-apps-banner";
import { UsagePanel } from "./usage-panel";

/**
 * The organization's home: plan and team at a glance, a hold banner when the month's activations call for one, apps
 * that stopped reporting, this month's usage, and a table of every app with what production and staging serve now.
 */
export function OrganizationDetail({ orgId }: { orgId: string }) {
  const members = useQuery({ queryKey: orgKeys.members(orgId), queryFn: () => listMembers(orgId) });
  const apps = useQuery({ queryKey: orgKeys.apps(orgId), queryFn: () => listApps(orgId) });
  const usage = useQuery({ queryKey: orgKeys.usageSummary(orgId), queryFn: () => getUsage(orgId) });
  const search = useSearchParams();
  const [registering, setRegistering] = useState(search?.get("register") === "1");
  const activations = new Map((usage.data?.byApp ?? []).map((a) => [a.appId, a.activations]));
  return (
    <OrgPage orgId={orgId}>
      {(org) => {
        const facts = [
          roleLabel(org.myRole),
          apps.data ? `${apps.data.length} ${apps.data.length === 1 ? "app" : "apps"}` : null,
          members.data ? `${members.data.length} ${members.data.length === 1 ? "member" : "members"}` : null,
        ].filter(Boolean);
        return (
          <div className="space-y-8">
            <HoldBanner orgId={orgId} overSince={usage.data?.overLimitTime} restrictAt={usage.data?.restrictTime} canBuy={canManageBilling(org.myRole)} />
            <PageHeader
              title={
                <span className="inline-flex flex-wrap items-center gap-2">
                  {org.name}
                  {usage.data?.plan ? (
                    <Badge variant="neutral" className="text-xs">
                      {usage.data.plan.name}
                    </Badge>
                  ) : null}
                </span>
              }
              description={facts.join(" · ")}
              actions={
                canManage(org.myRole) ? (
                  <button type="button" onClick={() => setRegistering(true)} disabled={registering} className={buttonClass.primary}>
                    <Plus aria-hidden />
                    Register app
                  </button>
                ) : null
              }
            />
            <SilentAppsBanner orgId={orgId} />
            {usage.data && apps.data ? <UsagePanel orgId={orgId} usage={usage.data} apps={apps.data} canReadBilling={canReadBilling(org.myRole)} /> : null}
            <AppsSection orgId={orgId} canRegister={canManage(org.myRole)} isOwner={org.myRole === Role.OWNER} activations={activations} registering={registering} onRegistering={setRegistering} />
          </div>
        );
      }}
    </OrgPage>
  );
}
