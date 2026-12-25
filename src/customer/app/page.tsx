import { OrganizationList } from "./organization-list";
import { SessionGate } from "./session-gate";

export default function HomePage() {
  return (
    <SessionGate returnTo="/">
      <OrganizationList />
    </SessionGate>
  );
}
