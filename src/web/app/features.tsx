import { ShieldCheck, Users, Waypoints } from "lucide-react";

const features = [
  { icon: Waypoints, title: "Channels", body: "Ship to staging first, then production. Each channel keeps its own rollout." },
  { icon: Users, title: "Approvals", body: "Protected channels wait for a different teammate with the right role to approve." },
  { icon: ShieldCheck, title: "Two keys", body: "Content and rollout are authorized separately, so access to PatchPilot alone ships nothing." },
];

/** Supporting capabilities, one compact card each. */
export function Features() {
  return (
    <ul aria-label="More features" className="reveal grid gap-4 pb-20 sm:grid-cols-3 lg:pb-28">
      {features.map((f) => (
        <li
          key={f.title}
          className="group rounded-2xl border bg-card p-6 shadow-xs transition duration-200 hover:-translate-y-1 hover:border-info/40 hover:shadow-lg hover:shadow-info/5"
        >
          <span className="grid size-10 place-items-center rounded-lg border bg-muted/50 transition-colors duration-200 group-hover:border-info/40 group-hover:text-info">
            <f.icon aria-hidden className="size-5" />
          </span>
          <h3 className="mt-5 font-semibold">{f.title}</h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{f.body}</p>
        </li>
      ))}
    </ul>
  );
}
