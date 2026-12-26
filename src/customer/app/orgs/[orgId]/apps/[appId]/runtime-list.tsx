"use client";

import { EmptyState, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";

import { formatTimestamp } from "../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { platformLabel, shortFingerprint } from "../../app-rules";
import { listRuntimes, orgKeys } from "../../queries";
import { DataTable, Td, Th, Tr } from "./data-table";

/** Registered native runtimes. A build only ever runs JavaScript made for its own runtime. */
export function RuntimeList({ orgId, appId }: { orgId: string; appId: string }) {
  const runtimes = useQuery({ queryKey: orgKeys.runtimes(orgId, appId), queryFn: () => listRuntimes(orgId, appId) });
  useEndSessionOnUnauthenticated(runtimes.error);

  let body;
  if (runtimes.isPending) {
    body = (
      <Loading label="Loading runtimes…" shape="rows" />
    );
  } else if (runtimes.isError) {
    body = <LoadError what="the runtimes" onRetry={() => void runtimes.refetch()} retrying={runtimes.isFetching} />;
  } else if (runtimes.data.length === 0) {
    body = <EmptyState title="No runtimes yet.">Registering a React Native release registers its runtime. Other frameworks don&apos;t have runtimes.</EmptyState>;
  } else {
    body = (
      <DataTable
        minWidth="40rem"
        head={
          <>
            <Th>Fingerprint</Th>
            <Th>Platform</Th>
            <Th>Built with</Th>
            <Th>Releases</Th>
          </>
        }
      >
        {runtimes.data.map((rt) => {
          const when = formatTimestamp(rt.createTime);
          return (
            <Tr key={rt.id}>
              <Td className="font-mono text-[13px]" title={rt.fingerprint}>
                {shortFingerprint(rt.fingerprint)}
              </Td>
              <Td>{platformLabel(rt.platform)}</Td>
              <Td className="text-muted-foreground">
                React Native {rt.frameworkVersion} · Hermes {rt.engineVersion} · {rt.buildVariant}
              </Td>
              <Td className="text-muted-foreground">
                {rt.releaseCount === 1 ? "1 release" : `${rt.releaseCount} releases`}
                {when ? (
                  <>
                    {" · since "}
                    <time dateTime={when.iso}>{when.text}</time>
                  </>
                ) : null}
              </Td>
            </Tr>
          );
        })}
      </DataTable>
    );
  }

  return (
    <section id="runtimes" aria-label="Runtimes">
      {body}
    </section>
  );
}
