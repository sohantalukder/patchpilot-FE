"use client";

import { useQuery } from "@tanstack/react-query";

import { api } from "../../../../../../../api";
import { orgKeys } from "../../../../../queries";
import { FeedbackList } from "../../feedback/feedback-list";
import { SectionCard } from "./event-sections";

/** What users wrote about this issue's errors (ADR-0057); nothing when none did. */
export function IssueFeedback({ orgId, appId, number, contact, canManage }: { orgId: string; appId: string; number: number; contact: boolean; canManage: boolean }) {
  const list = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "feedback", "issue", number, contact],
    queryFn: () => api.monitoring.listFeedback({ organizationId: orgId, appId, issueNumber: number, includeContact: contact }),
  });
  if (!list.data || list.data.feedback.length === 0) return null;
  const n = list.data.feedback.length;
  return (
    <SectionCard id="feedback" title="User feedback" meta={n === 1 ? "1 message" : `${n} messages`}>
      <div className="p-4">
        <FeedbackList orgId={orgId} appId={appId} feedback={list.data.feedback} contactShown={contact} canManage={canManage} linkIssues={false} />
      </div>
    </SectionCard>
  );
}
