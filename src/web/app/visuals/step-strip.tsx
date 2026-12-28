import Link from "next/link";

type Step = { label: string; href: string };

/** The path from an account to a first update on a device, shared by Get started and the Quickstart. */
export const quickstartSteps: Step[] = [
  { label: "Account", href: "/docs/get-started#create-account" },
  { label: "CLI", href: "/docs/quickstart#install-cli" },
  { label: "Keys and root", href: "/docs/quickstart#keys" },
  { label: "Release", href: "/docs/quickstart#release" },
  { label: "Update", href: "/docs/quickstart#update" },
  { label: "Deploy", href: "/docs/quickstart#deploy" },
  { label: "Verify", href: "/docs/quickstart#verify" },
];

/** A numbered row of linked steps. It wraps on wide screens and stacks on phones. */
export function StepStrip({ steps, label = "Steps" }: { steps: Step[]; label?: string }) {
  return (
    <nav aria-label={label} className="mt-6 mb-10">
      <ol className="m-0 flex list-none flex-col gap-2 p-0 md:flex-row md:flex-wrap md:items-center">
        {steps.map((s, i) => (
          <li key={s.href} className="flex items-center gap-2">
            <Link
              href={s.href}
              className="flex min-h-9 w-full items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-muted"
            >
              <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-info-soft font-mono text-xs text-info">
                {i + 1}
              </span>
              <span>
                <span className="sr-only">{`Step ${i + 1}: `}</span>
                {s.label}
              </span>
            </Link>
            {i < steps.length - 1 && (
              <span aria-hidden className="hidden text-muted-foreground md:inline">
                →
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
