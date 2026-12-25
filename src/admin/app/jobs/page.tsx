import { JobsPage } from "../jobs-page";
import { SessionGate } from "../session-gate";

export default function Page() {
  return (
    <SessionGate returnTo="/jobs">
      <JobsPage />
    </SessionGate>
  );
}
