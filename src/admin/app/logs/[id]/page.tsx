import { LogDetail } from "../../log-detail";
import { SessionGate } from "../../session-gate";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <SessionGate returnTo={`/logs/${encodeURIComponent(id)}`}>
      <LogDetail id={/^\d+$/.test(id) ? id : "0"} />
    </SessionGate>
  );
}
