import { SessionGate } from "../session-gate";
import { StaffRolesPage } from "../staff-roles-page";

export default function StaffPage() {
  return (
    <SessionGate returnTo="/staff">
      <StaffRolesPage />
    </SessionGate>
  );
}
