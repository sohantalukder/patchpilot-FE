"use client";

import type { StoreAction } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { EmptyState } from "@patchpilot/ui/page";

import { formatRelative } from "../../../../../dates";
import { DataTable, Td, Th, Tr } from "../data-table";
import { ApprovalRequest } from "./approval-request";
import { actionState, describeAction, requesterLabel } from "./store-rules";

const historySize = 10;

/** Store change requests: those waiting for a second member first, then the most recent others. */
export function StoreActions({ orgId, appId, actions, canApprove }: { orgId: string; appId: string; actions: StoreAction[]; canApprove: boolean }) {
  const waiting = actions.filter((a) => a.state === "awaiting_approval");
  const history = actions.filter((a) => a.state !== "awaiting_approval").slice(0, historySize);
  if (actions.length === 0) {
    return <EmptyState title="No store change requests yet.">Production changes from the CLI or this page that need a second member&apos;s approval wait here.</EmptyState>;
  }
  return (
    <div className="space-y-6">
      {waiting.length > 0 ? (
        <ul aria-label="Waiting for approval" className="space-y-3">
          {waiting.map((a) => (
            <ApprovalRequest key={a.id} orgId={orgId} appId={appId} action={a} canApprove={canApprove} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Nothing is waiting for approval.</p>
      )}
      {history.length > 0 ? (
        <DataTable
          minWidth="44rem"
          head={
            <>
              <Th>Change</Th>
              <Th>State</Th>
              <Th>Requested by</Th>
              <Th>When</Th>
            </>
          }
        >
          {history.map((a) => {
            const state = actionState(a.state);
            const when = formatRelative(a.finishTime ?? a.decideTime ?? a.createTime);
            return (
              <Tr key={a.id}>
                <Td className="max-w-md whitespace-normal">
                  {a.action ? describeAction(a.action) : "A store change"}
                  {a.result ? <span className="block text-xs text-muted-foreground [overflow-wrap:anywhere]">{a.result}</span> : null}
                </Td>
                <Td>
                  <Badge variant={state.tone}>{state.label}</Badge>
                </Td>
                <Td className="text-muted-foreground">{requesterLabel(a)}</Td>
                <Td className="whitespace-nowrap text-muted-foreground">
                  {when ? (
                    <time dateTime={when.iso} title={when.full}>
                      {when.text}
                    </time>
                  ) : null}
                </Td>
              </Tr>
            );
          })}
        </DataTable>
      ) : null}
    </div>
  );
}
