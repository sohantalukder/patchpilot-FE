"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { Loading, Section } from "@patchpilot/ui/page";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { buttonClass } from "@patchpilot/ui/buttons";
import Link from "next/link";
import { useState } from "react";

import { api } from "../../../../../../../api";
import { formatDateTime } from "../../../../../../../dates";
import { routes } from "../../../../../../../routes";
import { orgKeys } from "../../../../../queries";
import { DataTable, Td, Th, Tr } from "../../../data-table";
import { DeviceText } from "../../device-text";
import { isShortId, platformName } from "../../issue-rules";
import { MonitoringLoadState } from "../../monitoring-load-state";

const pageSize = 25;

/**
 * Every kept event of an issue, newest first, 25 a page: when, which code, which device, which installation. Loaded
 * only once asked for, so opening an issue reads one event.
 */
export function IssueEvents({ orgId, appId, number }: { orgId: string; appId: string; number: number }) {
  const [open, setOpen] = useState(false);
  const pages = usePageTokens();
  const events = useQuery({
    enabled: open,
    queryKey: [...orgKeys.issue(orgId, appId, number), "event-list", pages.token],
    queryFn: () => api.monitoring.listIssueEvents({ organizationId: orgId, appId, number, pageSize, pageToken: pages.token ?? "" }),
    placeholderData: keepPreviousData,
  });
  return (
    <Section id="events" title="Events" description="Every kept event of this issue, newest first. Events past the plan's days are deleted.">
      {!open ? (
        <button type="button" className={buttonClass.secondary} onClick={() => setOpen(true)}>
          Show all events
        </button>
      ) : events.isPending ? (
        <Loading label="Loading events…" shape="rows" />
      ) : events.isError ? (
        <MonitoringLoadState error={events.error} what="this issue's events" missing="Issue not found." onRetry={() => void events.refetch()} retrying={events.isFetching} />
      ) : (
        <div aria-busy={events.isFetching} className="space-y-3">
          <DataTable
            minWidth="44rem"
            head={
              <>
                <Th>Time</Th>
                <Th>App version</Th>
                <Th>Device</Th>
                <Th>OS</Th>
                <Th>Installation</Th>
              </>
            }
          >
            {events.data.events.map((e) => {
              const at = formatDateTime(e.time);
              return (
                <Tr key={e.id}>
                  <Td className="text-muted-foreground">{at ? <time dateTime={at.iso}>{at.text}</time> : "—"}</Td>
                  <Td className="font-mono text-[13px]">
                    <DeviceText>{e.appVersion || "—"}</DeviceText>
                    {e.appBuild ? <span className="text-muted-foreground"> ({e.appBuild})</span> : null}
                  </Td>
                  <Td>
                    <DeviceText>{e.device.model || "—"}</DeviceText>
                  </Td>
                  <Td>
                    {platformName(e.platform)} <DeviceText>{e.device.osVersion ?? ""}</DeviceText>
                  </Td>
                  <Td>
                    {isShortId(e.installation) ? (
                      <Link href={routes.appInstallation(orgId, appId, e.installation)} className="font-mono text-[13px] underline-offset-4 hover:underline">
                        {e.installation}
                      </Link>
                    ) : (
                      <span className="font-mono text-[13px]">{e.installation}</span>
                    )}
                    {e.verified ? null : (
                      <Badge variant="neutral" className="ml-2">
                        Not verified
                      </Badge>
                    )}
                  </Td>
                </Tr>
              );
            })}
          </DataTable>
          <Pager
            page={pages.page}
            nextToken={events.data.nextPageToken}
            onPrevious={pages.previous}
            onNext={pages.next}
            busy={events.isFetching}
            count={events.data.events.length}
            pageSize={pageSize}
          />
        </div>
      )}
    </Section>
  );
}
