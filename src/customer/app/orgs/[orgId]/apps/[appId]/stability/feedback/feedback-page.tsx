"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { EmptyState, Loading, PageHeader } from "@patchpilot/ui/page";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { api } from "../../../../../../api";
import { listOrganizations, organizationsKey } from "../../../../../../organization-list-query";
import { canManageIssues, canReadSensitiveMonitoring } from "../../../../../../permissions";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { orgKeys } from "../../../../queries";
import { MonitoringLoadState } from "../monitoring-load-state";
import { StabilityNav } from "../stability-nav";
import { FeedbackList } from "./feedback-list";

/** The app's user feedback inbox (ADR-0057): open or resolved, contact details on request for members who may see them. */
export function FeedbackPage({ orgId, appId }: { orgId: string; appId: string }) {
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const role = orgs.data?.find((o) => o.id === orgId)?.myRole;
  const [status, setStatus] = useState<"open" | "resolved">("open");
  const [contact, setContact] = useState(false);
  const list = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "feedback", status, contact],
    queryFn: () => api.monitoring.listFeedback({ organizationId: orgId, appId, status, includeContact: contact }),
    placeholderData: keepPreviousData,
  });
  useEndSessionOnUnauthenticated(list.error);
  let body;
  if (list.isPending) body = <Loading label="Loading feedback…" shape="rows" />;
  else if (list.isError) body = <MonitoringLoadState error={list.error} what="the feedback" missing="App not found." onRetry={() => void list.refetch()} retrying={list.isFetching} />;
  else if (list.data.feedback.length === 0) {
    body =
      status === "open" ? (
        <EmptyState title="No open feedback.">
          <p>
            Users send feedback from the app with <code>captureFeedback</code>, or in Flutter with <code>showMonitorFeedback</code>.
          </p>
        </EmptyState>
      ) : (
        <EmptyState title="No resolved feedback.">
          <p>Feedback you resolve shows here for 90 days.</p>
        </EmptyState>
      );
  } else {
    body = (
      <FeedbackList
        orgId={orgId}
        appId={appId}
        feedback={list.data.feedback}
        contactShown={contact}
        canManage={role !== undefined && canManageIssues(role)}
      />
    );
  }
  return (
    <div className="space-y-6">
      <PageHeader
        title="Feedback"
        description="What users wrote in the app, newest first, with the issue it is about. Kept 90 days."
        actions={<StabilityNav orgId={orgId} appId={appId} current="feedback" />}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Status" className="inline-flex rounded-lg bg-muted p-0.5">
          {(["open", "resolved"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={status === s}
              onClick={() => setStatus(s)}
              className={`min-h-8 rounded-md px-3 text-sm ${status === s ? "bg-background font-medium shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
            >
              {s === "open" ? "Open" : "Resolved"}
            </button>
          ))}
        </div>
        {role !== undefined && canReadSensitiveMonitoring(role) && !contact ? (
          <button type="button" className={buttonClass.secondary} onClick={() => setContact(true)}>
            Show names and emails
          </button>
        ) : null}
      </div>
      {contact ? <p className="text-sm text-muted-foreground">Showing the names and emails users gave. Each view is recorded in the audit log.</p> : null}
      {body}
    </div>
  );
}
