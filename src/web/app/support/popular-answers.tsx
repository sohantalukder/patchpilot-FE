import { ArrowRight } from "lucide-react";
import Link from "next/link";

export const answers = [
  { href: "/docs/troubleshooting#not-offered", title: "Why didn't my update arrive?" },
  { href: "/docs/faq#store-rules", title: "Do Apple and Google allow over-the-air updates?" },
  { href: "/docs/faq#offline", title: "What happens offline, or if a download fails?" },
  { href: "/docs/signing#two-keys", title: "How do the two signing keys work?" },
  { href: "/docs/troubleshooting#fell-back", title: "Why did a device go back to an earlier bundle?" },
  { href: "/docs/signing#lost-keys", title: "What if a signing key is lost or leaked?" },
];

/** Links to the docs sections people ask about most. */
export function PopularAnswers() {
  return (
    <section aria-labelledby="answers-heading" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:pb-20">
      <h2 id="answers-heading" className="text-3xl font-semibold tracking-tight text-balance">
        Common questions
      </h2>
      <ul className="mt-6 grid border-t md:grid-cols-2 md:gap-x-10">
        {answers.map((a) => (
          <li key={a.href} className="border-b">
            <Link href={a.href} className="group flex min-h-14 items-center justify-between gap-4 py-4 font-medium transition-colors hover:text-info">
              {a.title}
              <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-info motion-reduce:transition-none" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
