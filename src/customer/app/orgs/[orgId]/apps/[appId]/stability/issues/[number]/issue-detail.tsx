"use client";

import { timestampDate, type Timestamp } from "@bufbuild/protobuf/wkt";
import type { IssueViewer, VersionCount } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { DailyColumns, lastDays } from "@patchpilot/ui/charts";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { usePageTokens } from "@patchpilot/ui/pager";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Check, Copy, Link2 } from "lucide-react";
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
import { conditionLabel, countLabel, dailyPoints } from "../../issue-rules";
import { IssueAssigneeSelect, IssueBookmarkButton, IssuePriorityBadge, IssuePrioritySelect, IssueStateBadge, IssueStateButtons, SubstatusBadge } from "../../issue-state";
import { MonitoringLoadState } from "../../monitoring-load-state";
import { BuildPackages } from "./build-packages";
import { CauseChain, rawStack, ThreadList, type StackView } from "./cause-chain";
import { EventLogs } from "./event-logs";
import { EventTrace } from "./event-trace";
import { sourceUrl } from "../../code-link-rules";
import { useCodeSettings } from "../../code-settings";
import { AdditionalData, AttachedFiles, ViewHierarchy } from "./event-extra";
import { IssueCode } from "./issue-code";
import { IssueFeedback } from "./issue-feedback";
import { ReplayLink } from "./replay-link";
import { Breadcrumbs, Contexts, EventTags, GroupingSection, Highlights, JumpBar, SdkSection, SectionCard, ToolButton } from "./event-sections";
import { FrameStrip } from "./frame-strip";
import { IssueActivity } from "./issue-activity";
import { IssueEvents } from "./issue-events";
import { SimilarIssues } from "./issue-similar";
import { IssueTags } from "./issue-tags";
import { ScreenshotPanel } from "./screenshot-panel";
import { SymbolicationNotice } from "./symbolication-notice";

/** The period the issue page counts over. */
const days = 14;

/** Which kept event the page shows: the most complete recent one, or walking from the newest or the oldest. */
type Order = "recommended" | "latest" | "oldest";
const orders: { value: Order; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "latest", label: "Latest" },
  { value: "oldest", label: "Oldest" },
];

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

/** The last 24 UTC hours as ISO strings, oldest first, the slots of the hourly chart. */
function lastHours(now = new Date()): string[] {
  const end = new Date(now);
  end.setUTCMinutes(0, 0, 0);
  return Array.from({ length: 24 }, (_, i) => new Date(end.getTime() - (23 - i) * 3_600_000).toISOString());
}

const hourLabel = (iso: string) => (iso ? `${new Date(iso).toLocaleString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" })} UTC` : "");

/** Release markers: each version's first kept event, placed on the slot it fell in when that slot is on the chart. */
function releaseMarkers(versions: VersionCount[], slots: string[], slotMs: number) {
  if (slots.length === 0) return [];
  const start = new Date(slots[0]!.length === 10 ? `${slots[0]}T00:00:00Z` : slots[0]!).getTime();
  return versions.flatMap((v) => {
    if (!v.firstSeenTime) return [];
    const at = Math.floor((timestampDate(v.firstSeenTime).getTime() - start) / slotMs);
    return at > 0 && at < slots.length ? [{ at, label: v.appVersion || "unknown" }] : [];
  });
}

/** The events chart: the last 24 hours by hour, or the period by day, with where each release started. */
function EventsChart({ number, hourly, daily, versions }: { number: number; hourly: bigint[]; daily: bigint[]; versions: VersionCount[] }) {
  const [range, setRange] = useState<"24h" | "days">("24h");
  const hours = lastHours();
  const dayPoints = dailyPoints(daily);
  return (
    <SectionCard
      id="trend"
      title="Events"
      tools={
        <>
          <ToolButton on={range === "24h"} onClick={() => setRange("24h")}>
            24 hours
          </ToolButton>
          <ToolButton on={range === "days"} onClick={() => setRange("days")}>
            {days} days
          </ToolButton>
        </>
      }
    >
      <div className="px-4 py-3">
        {range === "24h" ? (
          <DailyColumns
            points={hours.map((h, i) => ({ day: h, value: Number(hourly[i] ?? 0n) }))}
            unit={["event", "events"]}
            label={`Issue #${number} events per hour, last 24 hours`}
            labelOf={hourLabel}
            markers={releaseMarkers(versions, hours, 3_600_000)}
            partial
          />
        ) : (
          <DailyColumns
            points={dayPoints}
            unit={["event", "events"]}
            label={`Issue #${number} events per day`}
            markers={releaseMarkers(versions, lastDays(daily.length), 86_400_000)}
            partial
          />
        )}
      </div>
    </SectionCard>
  );
}

/** A small titled block in the sidebar. */
function SideBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </div>
  );
}

/** Who opened the issue page, most recent first. */
function SeenBy({ viewers }: { viewers: IssueViewer[] }) {
  if (viewers.length === 0) return <p className="text-sm text-muted-foreground">Nobody yet.</p>;
  return (
    <ul aria-label="Seen by" className="flex flex-wrap gap-1.5">
      {viewers.map((v) => {
        const at = formatRelative(v.seenTime);
        return (
          <li key={v.identityId} title={at ? `${v.name}, ${at.text}` : v.name} className="inline-flex h-7 items-center rounded-full bg-muted px-2.5 text-xs">
            <DeviceText>{v.name || "A member"}</DeviceText>
          </li>
        );
      })}
    </ul>
  );
}

/** "2 hours ago in 4.2.0", for first and last seen. */
function Seen({ label, time, version }: { label: string; time?: Timestamp; version: string }) {
  const t = formatRelative(time);
  return (
    <span>
      {label} {t ? <time dateTime={t.iso} title={t.full}>{t.text}</time> : "—"}
      {version ? (
        <>
          {" "}
          in <DeviceText className="font-mono">{version}</DeviceText>
        </>
      ) : null}
    </span>
  );
}

/**
 * One issue in Sentry's layout with PatchPilot's look: the header with its controls and counts, the events chart,
 * then one kept event (recommended, or walked from the newest or oldest) section by section with a jump bar, and a
 * sidebar with where it happens, who saw it, activity and similar issues.
 */
export function IssueDetail({ orgId, appId, number }: { orgId: string; appId: string; number: number }) {
  const router = useRouter();
  const [includeSensitive, setIncludeSensitive] = useState(false);
  const [order, setOrder] = useState<Order>("recommended");
  const [view, setView] = useState<StackView>("relevant");
  const [oldestFirst, setOldestFirst] = useState(false);
  const [copied, setCopied] = useState(false);
  const pages = usePageTokens(`${includeSensitive}-${order}`);
  const issue = useQuery({
    queryKey: [...orgKeys.issue(orgId, appId, number), days],
    queryFn: () => api.monitoring.getIssue({ organizationId: orgId, appId, number, days }),
  });
  const events = useQuery({
    queryKey: [...orgKeys.issue(orgId, appId, number), "events", order, includeSensitive, pages.token],
    queryFn: () => api.monitoring.listIssueEvents({ organizationId: orgId, appId, number, order, pageSize: 1, pageToken: pages.token ?? "", includeSensitive }),
    placeholderData: keepPreviousData,
  });
  const codeSettings = useCodeSettings(orgId, appId);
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
  const manage = role !== undefined && canManageIssues(role);
  const { issue: i, versions } = issue.data;
  if (!i) return <EmptyState title="Issue not found.">It may not exist, or it belongs to an organization you&apos;re not in.</EmptyState>;
  const event = events.data?.events[0];
  const condition = conditionLabel(i, formatDateTime(i.ignoreUntilTime)?.text);
  const at = formatDateTime(event?.time);
  const showsFrames = Boolean(event?.screenshot || event?.frames);
  const sections = event
    ? [
        { id: "highlights", label: "Highlights" },
        { id: "stack", label: "Stack trace" },
        ...(event.threads.length ? [{ id: "threads", label: "Threads" }] : []),
        { id: "code", label: "Code" },
        { id: "breadcrumbs", label: "Breadcrumbs" },
        { id: "logs", label: "Logs" },
        { id: "trace", label: "Trace" },
        ...(showsFrames ? [{ id: "screen", label: "Screenshot" }] : []),
        { id: "tags", label: "Tags" },
        { id: "contexts", label: "Contexts" },
        ...(Object.keys(event.extra).length ? [{ id: "extra", label: "Additional data" }] : []),
        ...(event.viewHierarchy ? [{ id: "views", label: "View hierarchy" }] : []),
        ...(event.files.length ? [{ id: "files", label: "Attachments" }] : []),
        { id: "packages", label: "Packages" },
        { id: "sdk", label: "SDK" },
        ...(event.grouping ? [{ id: "grouping", label: "Event grouping" }] : []),
        { id: "events", label: "All events" },
      ]
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {back}
        <span className="text-sm text-muted-foreground">/ #{i.number}</span>
        <div className="ml-auto flex flex-wrap gap-2">
          <IssueBookmarkButton orgId={orgId} appId={appId} number={i.number} bookmarked={i.bookmarked} />
          <ShareLink path={routes.appIssue(orgId, appId, i.number)} />
        </div>
      </div>

      <header className="flex flex-wrap items-start gap-x-8 gap-y-4">
        <div className="min-w-0 flex-[999_1_36rem] space-y-2">
          <h1 className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-heading text-2xl font-semibold tracking-tight">
            <DeviceText className="break-words">{i.type || "Error"}</DeviceText>
            {i.culprit ? <DeviceText className="font-mono text-sm font-normal tracking-normal text-muted-foreground">{i.culprit}</DeviceText> : null}
          </h1>
          {i.message ? <DeviceText className="block text-sm break-words text-foreground/85">{i.message}</DeviceText> : null}
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <IssueStateBadge state={i.state} />
            <SubstatusBadge issue={i} />
            {i.handled ? null : <Badge variant="danger">Unhandled</Badge>}
            {!manage ? <IssuePriorityBadge priority={i.priority} /> : null}
            {!manage && i.assigneeId ? <Badge variant="neutral">Assigned to {i.assigneeName || "a former member"}</Badge> : null}
            {i.unsymbolicated ? <Badge variant="neutral">Unsymbolicated</Badge> : null}
            {i.overflow ? <Badge variant="warning">Over the new-issue cap</Badge> : null}
            <Seen label="First seen" time={i.firstSeenTime} version={i.firstAppVersion} />
            <span aria-hidden>·</span>
            <Seen label="Last seen" time={i.lastSeenTime} version={i.lastAppVersion} />
          </div>
          {condition ? <p className="text-sm text-muted-foreground">{condition}</p> : null}
        </div>
        <dl className="flex gap-8">
          <div>
            <dt className="text-xs text-muted-foreground">Events, {days} days</dt>
            <dd className="font-heading text-2xl font-semibold tabular-nums">{Number(i.events).toLocaleString("en-US")}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Installations</dt>
            <dd className="font-heading text-2xl font-semibold tabular-nums">{Number(i.installations).toLocaleString("en-US")}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">All time</dt>
            <dd className="font-heading text-2xl font-semibold tabular-nums">{Number(i.totalEvents).toLocaleString("en-US")}</dd>
          </div>
        </dl>
      </header>

      {manage ? (
        <div className="flex flex-wrap items-center gap-2 border-y py-2.5">
          <IssueStateButtons orgId={orgId} appId={appId} numbers={[i.number]} current={i.state} />
          <span aria-hidden className="mx-1 h-6 w-px bg-border" />
          <IssuePrioritySelect orgId={orgId} appId={appId} number={i.number} current={i.priority} />
          <IssueAssigneeSelect orgId={orgId} appId={appId} numbers={[i.number]} current={i.assigneeId} />
        </div>
      ) : null}

      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[999_1_44rem] space-y-4">
          <EventsChart number={i.number} hourly={i.hourly} daily={i.daily} versions={versions} />

          <div className="flex flex-wrap items-center gap-2">
            <div role="tablist" aria-label="Which event" className="inline-flex rounded-md border bg-card p-0.5">
              {orders.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="tab"
                  aria-selected={order === o.value}
                  onClick={() => setOrder(o.value)}
                  className={`h-7 rounded px-3 text-xs font-medium ${order === o.value ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            {event ? (
              <span className="font-mono text-xs text-muted-foreground">
                Event {event.id.slice(0, 8)}
                {at ? (
                  <>
                    {" · "}
                    <time dateTime={at.iso}>{at.text}</time>
                  </>
                ) : null}
              </span>
            ) : null}
            {event ? <ReplayLink orgId={orgId} appId={appId} sessionId={event.sessionId} time={event.time} /> : null}
            <div className="ml-auto flex flex-wrap gap-2">
              {role !== undefined && canReadSensitiveMonitoring(role) && !includeSensitive ? (
                <button type="button" className={buttonClass.secondary} onClick={() => setIncludeSensitive(true)}>
                  Show user IDs, source and screen
                </button>
              ) : null}
              {order !== "recommended" ? (
                <>
                  <button type="button" className={buttonClass.secondary} disabled={pages.page === 1 || events.isFetching} onClick={pages.previous}>
                    {order === "latest" ? "Newer" : "Older"}
                  </button>
                  <button
                    type="button"
                    className={buttonClass.secondary}
                    disabled={!events.data?.nextPageToken || events.isFetching}
                    onClick={() => events.data?.nextPageToken && pages.next(events.data.nextPageToken)}
                  >
                    {order === "latest" ? "Older" : "Newer"}
                  </button>
                </>
              ) : null}
            </div>
          </div>
          {includeSensitive ? (
            <p role="status" className="text-sm text-muted-foreground">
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
            <div aria-busy={events.isFetching} className="space-y-4">
              <div className="sticky top-0 z-10 -mx-1 bg-background/95 px-1 py-2 backdrop-blur">
                <JumpBar sections={sections} />
              </div>
              <Highlights event={event} />
              <SectionCard
                id="stack"
                title="Stack trace"
                tools={
                  <>
                    <ToolButton on={view === "relevant"} onClick={() => setView("relevant")}>
                      Most relevant
                    </ToolButton>
                    <ToolButton on={view === "full"} onClick={() => setView("full")}>
                      Full stack
                    </ToolButton>
                    <ToolButton on={view === "raw"} onClick={() => setView("raw")}>
                      Raw
                    </ToolButton>
                    <ToolButton on={oldestFirst} onClick={() => setOldestFirst(!oldestFirst)}>
                      Oldest first
                    </ToolButton>
                    <ToolButton
                      label="Copy the stack trace"
                      onClick={() => {
                        void navigator.clipboard?.writeText(rawStack(event.exceptions, event.rawTrace)).then(() => {
                          setCopied(true);
                          setTimeout(() => setCopied(false), 1500);
                        });
                      }}
                    >
                      {copied ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
                      {copied ? "Copied" : "Copy"}
                    </ToolButton>
                  </>
                }
              >
                <div className="space-y-3 p-4">
                  <SymbolicationNotice event={event} />
                  <CauseChain
                    exceptions={event.exceptions}
                    rawTrace={event.rawTrace}
                    view={view}
                    oldestFirst={oldestFirst}
                    sourceLink={(f) => sourceUrl(codeSettings.data?.mappings ?? [], f.file, Number(f.line))}
                  />
                </div>
              </SectionCard>
              {event.threads.length ? (
                <div id="threads" className="scroll-mt-20">
                  <ThreadList threads={event.threads} />
                </div>
              ) : null}
              <IssueCode
                orgId={orgId}
                appId={appId}
                number={i.number}
                event={event}
                trackers={codeSettings.data?.trackerList ?? []}
                title={`${i.type || "Error"}${i.message ? `: ${i.message}` : ""}`}
                canManage={manage}
                assigneeId={i.assigneeId}
              />
              <IssueFeedback orgId={orgId} appId={appId} number={i.number} contact={includeSensitive} canManage={manage} />
              <Breadcrumbs event={event} />
              <EventLogs orgId={orgId} appId={appId} number={number} eventId={event.id} />
              <EventTrace orgId={orgId} appId={appId} traceId={event.traceId} />
              {showsFrames ? (
                <SectionCard id="screen" title="Screenshot and the seconds before">
                  <div className="space-y-3 p-4">
                    {event.screenshot ? <ScreenshotPanel orgId={orgId} appId={appId} screenshot={event.screenshot} /> : null}
                    {event.frames ? <FrameStrip orgId={orgId} appId={appId} frames={event.frames} /> : null}
                  </div>
                </SectionCard>
              ) : null}
              <EventTags event={event} />
              <Contexts orgId={orgId} appId={appId} event={event} />
              <AdditionalData event={event} />
              <ViewHierarchy event={event} />
              <AttachedFiles orgId={orgId} appId={appId} event={event} />
              <BuildPackages orgId={orgId} appId={appId} event={event} />
              <SdkSection event={event} />
              <GroupingSection event={event} />
            </div>
          )}
          <IssueEvents orgId={orgId} appId={appId} number={i.number} />
        </div>

        <aside aria-label="About this issue" className="min-w-0 flex-[1_1_20rem] space-y-6 lg:max-w-sm">
          {versions.length > 0 ? (
            <SideBlock title="Releases">
              <ul aria-label="App versions" className="flex flex-wrap gap-2">
                {versions.map((v) => (
                  <li key={v.appVersion} className="rounded-md border px-2 py-0.5 text-xs">
                    <DeviceText className="font-mono">{v.appVersion || "unknown"}</DeviceText>
                    <span className="text-muted-foreground"> · {countLabel(v.events, "event", "events")}</span>
                  </li>
                ))}
              </ul>
            </SideBlock>
          ) : null}
          <SideBlock title="Seen by">
            <SeenBy viewers={i.seenBy} />
          </SideBlock>
          <IssueTags orgId={orgId} appId={appId} number={i.number} days={days} />
          <IssueActivity orgId={orgId} appId={appId} issue={i} />
          <SimilarIssues orgId={orgId} appId={appId} number={i.number} canManage={manage} />
        </aside>
      </div>
    </div>
  );
}
