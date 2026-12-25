import { SessionGate } from "./session-gate";
import { StaffHome } from "./staff-home";

export default function HomePage() {
  return (
    <SessionGate returnTo="/">
      <StaffHome />
    </SessionGate>
  );
}
