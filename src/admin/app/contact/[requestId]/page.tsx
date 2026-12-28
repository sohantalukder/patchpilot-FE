import { ContactView } from "../../contact-view";
import { SessionGate } from "../../session-gate";

export default async function Page({ params }: { params: Promise<{ requestId: string }> }) {
  const { requestId } = await params;
  return (
    <SessionGate returnTo={`/contact/${encodeURIComponent(requestId)}`}>
      <ContactView requestId={requestId} />
    </SessionGate>
  );
}
