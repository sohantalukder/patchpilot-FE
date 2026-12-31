import { notFound } from "next/navigation";

import { routes } from "../../../../../../../routes";
import { SessionGate } from "../../../../../../../session-gate";
import { IssueDetail } from "./issue-detail";

/** The path the new-issue email links to: /orgs/{org}/apps/{app}/stability/issues/{number}. */
export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string; number: string }> }) {
  const { orgId, appId, number } = await params;
  if (!/^[1-9][0-9]{0,9}$/.test(number) || Number(number) > 2_147_483_647) notFound();
  return (
    <SessionGate returnTo={routes.appIssue(orgId, appId, Number(number))}>
      <IssueDetail orgId={orgId} appId={appId} number={Number(number)} />
    </SessionGate>
  );
}
