"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { DailyColumns } from "@patchpilot/ui/charts";
import { DetailList, EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { usePageTokens } from "@patchpilot/ui/pager";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Check, Link2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { api } from "../../../../../../../api";
import { formatDateTime, formatRelative } from "../../../../../../../dates";
import { listOrganizations, organizationsKey } from "../../../../../../../organization-list-query";
import { canManageIssues, canReadSensitiveMonitoring } from "../../../../../../../permissions";
import { routes } from "../../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../../session";
import { orgKeys } from "../../../../../queries";
import { DeviceText } from "../../device-text";
import { conditionLabel, countLabel, dailyPoints, platformName } from "../../issue-rules";
import { IssueAssigneeSelect, IssueBookmarkButton, IssuePriorityBadge, IssuePrioritySelect, IssueStateBadge, IssueStateButtons, SubstatusBadge } from "../../issue-state";
import { IssueActivity } from "./issue-activity";
import { IssueEvents } from "./issue-events";
import { SimilarIssues } from "./issue-similar";
import { IssueTags } from "./issue-tags";
import { MonitoringLoadState } from "../../monitoring-load-state";
import { CauseChain, ThreadList } from "./cause-chain";
import { EventFacts } from "./event-facts";
import { FrameStrip } from "./frame-strip";
import { ScreenshotPanel } from "./screenshot-panel";
import { SymbolicationNotice } from "./symbolication-notice";

/** The period the issue page counts over. */
const days = 14;

/** Copies this page's address, the link teammates open the issue from. */
function ShareLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={buttonClass.secondary}
      onClick={() => {
        void navigator.clipboard?.writeText(new URL(path, window.location.origin).href).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
    >
      {copied ? <Check aria-hidden className="size-4" /> : <Link2 aria-hidden className="size-4" />}
      {copied ? "Link copied" : "Copy link"}
    </button>
  );
}

/**
 * One issue: its state and counts, the daily trend and versions, then one kept event at a time (newest first): the
 * cause chain on the left, the steps and device and app details on the right. Older and newer step through events.
 */
export function IssueDetail({ orgId, appId, number }: { orgId: string; appId: string; number: number }) {
  const router = useRouter();
  const [includeSensitive, setIncludeSensitive] = useState(false);
  const pages = usePageTokens(String(includeSensitive));
  const issue = useQuery({
    queryKey: [...orgKeys.issue(orgId, appId, number), days],
    queryFn: () => api.monitoring.getIssue({ organizationId: orgId, appId, number, days }),
  });
  const events = useQuery({
    queryKey: [...orgKeys.issue(orgId, appId, number), "events", includeSensitive, pages.token],
    queryFn: () => api.monitoring.listIssueEvents({ organizationId: orgId, appId, number, pageSize: 1, pageToken: pages.token ?? "", includeSensitive }),
    placeholderData: keepPreviousData,
  });
  const mergedInto = issue.data?.issue?.number;
  useEffect(() => {
    if (mergedInto !== undefined && mergedInto !== number) router.replace(routes.appIssue(orgId, appId, mergedInto));
  }, [mergedInto, number, orgId, appId, router]);
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  useEndSessionOnUnauthenticated(issue.error ?? events.error);

  const back = (
    <Link href={routes.appStability(orgId, appId)} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
      ← Issues
    </Link>
  );
  if (issue.isPending) return <Loading label="Loading issue…" shape="text" />;
  if (issue.isError) {
    return (
      <div className="space-y-6">
        {back}
        <h1 className="sr-only">Issue #{number}</h1>
        <MonitoringLoadState error={issue.error} what="this issue" missing="Issue not found." onRetry={() => void issue.refetch()} retrying={issue.isFetching} />
      </div>
    );
  }

  const role = orgs.data?.find((o) => o.id === orgId)?.myRole;
  const { issue: i, versions } = issue.data;
  if (!i) return <EmptyState title="Issue not found.">It may not exist, or it belongs to an organization you&apos;re not in.</EmptyState>;
  const first = formatDateTime(i.firstSeenTime);
  const last = formatRelative(i.lastSeenTime);
  const event = events.data?.events[0];
  const condition = conditionLabel(i, formatDateTime(i.ignoreUntilTime)?.text);

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        {back}
        <PageHeader
          title={
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                <span className="font-mono text-muted-foreground">#{i.number}</span> <DeviceText>{i.type || "Error"}</DeviceText>
              </span>
              <IssueStateBadge state={i.state} />
              <SubstatusBadge issue={i} />
              {role === undefined || !canManageIssues(role) ? <IssuePriorityBadge priority={i.priority} /> : null}
              {(role === undefined || !canManageIssues(role)) && i.assigneeId ? <Badge variant="neutral">Assigned to {i.assigneeName || "a former member"}</Badge> : null}
              {i.unsymbolicated ? <Badge variant="neutral">Unsymbolicated</Badge> : null}
              {i.overflow ? <Badge variant="warning">Over the new-issue cap</Badge> : null}
            </span>
          }
          description={
            i.message || condition ? (
              <>
                {i.message ? <DeviceText className="block break-words">{i.message}</DeviceText> : null}
                {condition ? <span className="mt-1 block text-sm text-muted-foreground">{condition}</span> : null}
              </>
            ) : undefined
          }
          actions={
            <>
              {role !== undefined && canManageIssues(role) ? (
                <>
                  <IssuePrioritySelect orgId={orgId} appId={appId} number={i.number} current={i.priority} />
                  <IssueAssigneeSelect orgId={orgId} appId={appId} numbers={[i.number]} current={i.assigneeId} />
                  <IssueStateButtons orgId={orgId} appId={appId} numbers={[i.number]} current={i.state} />
                </>
              ) : null}
              <IssueBookmarkButton orgId={orgId} appId={appId} number={i.number} bookmarked={i.bookmarked} />
              <ShareLink path={routes.appIssue(orgId, appId, i.number)} />
            </>
          }
        />
      </div>

      <Section id="trend" title="Trend" description={`Events per day over the last ${days} days.`}>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <DailyColumns points={dailyPoints(i.daily)} unit={["event", "events"]} label={`Issue #${i.number} events per day`} partial />
          <DetailList
            items={[
              { label: `Events, ${days} days`, value: <span className="font-mono text-[13px]">{Number(i.events).toLocaleString("en-US")}</span> },
              { label: "Installations", value: <span className="font-mono text-[13px]">{Number(i.installations).toLocaleString("en-US")}</span> },
              { label: "Total events", value: <span className="font-mono text-[13px]">{Number(i.totalEvents).toLocaleString("en-US")}</span> },
              { label: "First seen", value: first ? <time dateTime={first.iso}>{first.text}</time> : "—" },
              { label: "Last seen", value: last ? <time dateTime={last.iso} title={last.full}>{last.text}</time> : "—" },
              { label: "Versions", value: <span className="font-mono text-[13px]">{i.firstAppVersion === i.lastAppVersion ? i.lastAppVersion : `${i.firstAppVersion} → ${i.lastAppVersion}`}</span> },
              { label: "Platforms", value: i.platforms.map(platformName).join(", ") || "—" },
            ]}
          />
        </div>
        {versions.length > 0 ? (
          <ul aria-label="App versions" className="mt-4 flex flex-wrap gap-2">
            {versions.map((v) => (
              <li key={v.appVersion} className="rounded-md border px-2 py-0.5 text-xs">
                <DeviceText className="font-mono">{v.appVersion || "unknown"}</DeviceText>
                <span className="text-muted-foreground"> · {countLabel(v.events, "event", "events")}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </Section>

      <Section
        id="event"
        title={pages.page === 1 ? "Latest event" : `Event ${pages.page}, counting back from the latest`}
        description="Sampling keeps some events of each issue; step through them newest first."
        action={
          <>
            {role !== undefined && canReadSensitiveMonitoring(role) && !includeSensitive ? (
              <button type="button" className={buttonClass.secondary} onClick={() => setIncludeSensitive(true)}>
                Show user IDs, source and screen
              </button>
            ) : null}
            <div className="inline-flex gap-2">
              <button type="button" className={buttonClass.secondary} disabled={pages.page === 1 || events.isFetching} onClick={pages.previous}>
                Newer
              </button>
              <button
                type="button"
                className={buttonClass.secondary}
                disabled={!events.data?.nextPageToken || events.isFetching}
                onClick={() => events.data?.nextPageToken && pages.next(events.data.nextPageToken)}
              >
                Older
              </button>
            </div>
          </>
        }
      >
        {includeSensitive ? (
          <p role="status" className="mb-3 text-sm text-muted-foreground">
            Showing user ID hashes, source lines, screenshots and frames. Each view is recorded in the audit log.
          </p>
        ) : null}
        {events.isPending ? (
          <Loading label="Loading event…" shape="text" />
        ) : events.isError ? (
          <MonitoringLoadState error={events.error} what="this issue's events" missing="No events kept." onRetry={() => void events.refetch()} retrying={events.isFetching} />
        ) : !event ? (
          <EmptyState title="No events kept.">Older events past the plan&apos;s days are deleted; the counts above stay.</EmptyState>
        ) : (
          <div aria-busy={events.isFetching} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="min-w-0 space-y-3">
              <SymbolicationNotice event={event} />
              <CauseChain exceptions={event.exceptions} rawTrace={event.rawTrace} />
              <ThreadList threads={event.threads} />
              {event.screenshot ? <ScreenshotPanel orgId={orgId} appId={appId} screenshot={event.screenshot} /> : null}
              {event.frames ? <FrameStrip orgId={orgId} appId={appId} frames={event.frames} /> : null}
            </div>
            <EventFacts orgId={orgId} appId={appId} event={event} />
          </div>
        )}
      </Section>
      <IssueTags orgId={orgId} appId={appId} number={i.number} days={days} />
      <IssueEvents orgId={orgId} appId={appId} number={i.number} />
      <SimilarIssues orgId={orgId} appId={appId} number={i.number} canManage={role !== undefined && canManageIssues(role)} />
      <IssueActivity orgId={orgId} appId={appId} issue={i} />
    </div>
  );
}
