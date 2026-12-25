import { LogsPage } from "../logs-page";
import { SessionGate } from "../session-gate";

export default async function Page({ searchParams }: { searchParams: Promise<{ request?: string }> }) {
  const { request } = await searchParams;
  return (
    <SessionGate returnTo="/logs">
      <LogsPage initialRequestId={typeof request === "string" ? request : ""} />
    </SessionGate>
  );
}
