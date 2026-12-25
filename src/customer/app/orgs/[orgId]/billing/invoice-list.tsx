"use client";

import type { Invoice } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { EmptyState, Section } from "@patchpilot/ui/page";
import { useMutation } from "@tanstack/react-query";
import { DownloadIcon, LoaderCircleIcon } from "lucide-react";
import { useState } from "react";

import { actionErrorMessage } from "../../../action-error";
import { api } from "../../../api";
import { formatTimestamp } from "../../../dates";
import { DataTable, Td, Th, Tr } from "../apps/[appId]/data-table";
import { moneyLabel, statusLabel } from "./billing-rules";
import { openExternal } from "./open-external";

/** Invoices for this organization, newest first; each download link is fetched fresh because it expires. */
export function InvoiceList({ orgId, invoices }: { orgId: string; invoices: Invoice[] }) {
  const [error, setError] = useState<unknown>(null);
  return (
    <Section id="invoices" title="Invoices" description="The last 24 invoices are listed.">
      {invoices.length === 0 ? (
        <EmptyState title="No invoices yet." />
      ) : (
        <DataTable
          head={
            <>
              <Th>Date</Th>
              <Th>Number</Th>
              <Th className="text-right">Total</Th>
              <Th>Status</Th>
              <Th>
                <span className="sr-only">Download</span>
              </Th>
            </>
          }
        >
          {invoices.map((i) => {
            const billed = formatTimestamp(i.billTime);
            return (
              <Tr key={i.id}>
                <Td>{billed ? <time dateTime={billed.iso}>{billed.text}</time> : "—"}</Td>
                <Td className="font-mono text-[13px]">{i.number || "—"}</Td>
                <Td className="text-right">{moneyLabel(i.totalMinor, i.currency)}</Td>
                <Td>
                  <Badge variant={i.status === "past_due" ? "warning" : "success"}>{i.status === "past_due" ? statusLabel("past_due") : "Paid"}</Badge>
                </Td>
                <Td className="text-right">
                  <DownloadButton orgId={orgId} invoice={i} onError={setError} />
                </Td>
              </Tr>
            );
          })}
        </DataTable>
      )}
      {error ? <p role="alert" className="mt-2 text-sm text-destructive">{actionErrorMessage(error, { unavailable: "Invoices can't be opened right now." })}</p> : null}
    </Section>
  );
}

/** One invoice's download; each row has its own request, so several can run at once. */
function DownloadButton({ orgId, invoice, onError }: { orgId: string; invoice: Invoice; onError: (e: unknown) => void }) {
  const get = useMutation({
    mutationFn: () => api.billing.getInvoiceLink({ organizationId: orgId, invoiceId: invoice.id }),
    onMutate: () => onError(null),
    onSuccess: (res) => openExternal(res.invoiceUrl),
    onError,
  });
  return (
    <button
      type="button"
      className={buttonClass.secondary}
      aria-busy={get.isPending}
      onClick={() => get.mutate()}
      aria-label={`Download invoice ${invoice.number || invoice.id}`}
    >
      {get.isPending ? (
        <LoaderCircleIcon aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
      ) : (
        <DownloadIcon aria-hidden className="size-4" />
      )}
      Download
    </button>
  );
}
