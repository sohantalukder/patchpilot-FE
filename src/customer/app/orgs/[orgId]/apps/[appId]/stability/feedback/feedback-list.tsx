"use client";

import type { UserFeedback } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";

import { actionErrorMessage } from "../../../../../../action-error";
import { api } from "../../../../../../api";
import { formatRelative } from "../../../../../../dates";
import { routes } from "../../../../../../routes";
import { orgKeys } from "../../../../queries";
import { DeviceText } from "../device-text";

/** Who sent it, as the list shows it: the name and email given, or that none was (or may be shown). */
export function contactLine(f: Pick<UserFeedback, "name" | "email">, shown: boolean): string {
  if (!shown) return "";
  const parts = [f.name, f.email].filter(Boolean);
  return parts.length ? parts.join(" · ") : "No contact given";
}

/**
 * User feedback (ADR-0057), newest first: the message, when and on which build, who sent it when contact details are
 * shown, the issue it is about, and Resolve or Reopen for members who triage. Messages and contacts are user input,
 * shown as plain text.
 */
export function FeedbackList({ orgId, appId, feedback, contactShown, canManage, linkIssues = true }: {
  orgId: string;
  appId: string;
  feedback: UserFeedback[];
  contactShown: boolean;
  canManage: boolean;
  linkIssues?: boolean;
}) {
  const client = useQueryClient();
  const set = useMutation({
    mutationFn: (v: { id: string; status: string }) => api.monitoring.setFeedbackStatus({ organizationId: orgId, appId, ...v }),
    onSuccess: () => void client.invalidateQueries({ queryKey: [...orgKeys.app(orgId, appId), "feedback"] }),
  });
  return (
    <div className="space-y-2">
      <ul className="divide-y rounded-md border bg-card">
        {feedback.map((f) => {
          const at = formatRelative(f.time);
          const contact = contactLine(f, contactShown);
          return (
            <li key={f.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 py-3 text-sm">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="break-words whitespace-pre-wrap">
                  <DeviceText>{f.message}</DeviceText>
                </p>
                <p className="text-xs text-muted-foreground">
                  {at ? <time dateTime={at.iso} title={at.full}>{at.text}</time> : null}
                  {` · ${f.appVersion} (${f.appBuild})`}
                  {contact ? (
                    <>
                      {" · "}
                      <DeviceText>{contact}</DeviceText>
                    </>
                  ) : null}
                  {linkIssues && f.issueNumber ? (
                    <>
                      {" · about "}
                      <Link href={routes.appIssue(orgId, appId, f.issueNumber)} className="underline underline-offset-4">
                        <DeviceText>{`#${f.issueNumber} ${f.issueType}`}</DeviceText>
                      </Link>
                    </>
                  ) : null}
                </p>
              </div>
              {canManage ? (
                <button
                  type="button"
                  className={buttonClass.secondary}
                  disabled={set.isPending}
                  onClick={() => set.mutate({ id: f.id, status: f.status === "resolved" ? "open" : "resolved" })}
                >
                  {f.status === "resolved" ? "Reopen" : "Resolve"}
                </button>
              ) : f.status === "resolved" ? (
                <span className="text-xs text-muted-foreground">Resolved</span>
              ) : null}
            </li>
          );
        })}
      </ul>
      {set.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {actionErrorMessage(set.error, { permission_denied: "Only members who triage issues resolve feedback." })}
        </p>
      ) : null}
    </div>
  );
}
