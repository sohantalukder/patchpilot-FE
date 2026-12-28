import { buttonVariants } from "@patchpilot/ui/components/button";
import { ArrowRight, BookOpen, Check, LogIn, Mail, ShieldAlert, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { signInUrl } from "../console-url";

const textLink = "inline-flex min-h-11 items-center gap-1.5 rounded-sm font-medium text-foreground underline-offset-4 hover:underline";

function Path({ icon: Icon, title, body, children }: { icon: LucideIcon; title: string; body: string; children: ReactNode }) {
  return (
    <li className="flex flex-col rounded-xl border bg-card p-6 transition-colors duration-200 hover:border-info/40 sm:p-7">
      <span className="grid size-10 place-items-center rounded-lg border bg-muted/50 text-info">
        <Icon aria-hidden className="size-5" />
      </span>
      <h3 className="mt-5 text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-pretty text-muted-foreground">{body}</p>
      <div className="mt-auto pt-6">{children}</div>
    </li>
  );
}

const ticketFacts = ["Attach screenshots, logs or exports, up to 10 MiB each.", "Staff see only what you put in the ticket.", "They look at your apps only if an owner allows it."];

/** Four ways to get help, each with one main action: a console ticket, the form below, the disclosure policy, or the docs. */
export function SupportPaths() {
  return (
    <section aria-labelledby="paths-heading" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
      <h2 id="paths-heading" className="text-3xl font-semibold tracking-tight text-balance">
        Choose your path
      </h2>
      <ul className="mt-8 grid gap-4 md:grid-cols-2">
        <Path icon={LogIn} title="I have an account" body="Sign in, then open Support in the sidebar and choose New ticket. Support then knows which organization you mean.">
          <ul className="mb-6 space-y-2 text-sm text-muted-foreground">
            {ticketFacts.map((f) => (
              <li key={f} className="flex gap-2">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
                {f}
              </li>
            ))}
          </ul>
          <a href={signInUrl} className={buttonVariants({ size: "lg", className: "h-11 px-5" })}>
            Sign in to open a ticket
            <ArrowRight aria-hidden />
          </a>
        </Path>
        <Path icon={Mail} title="I don't have an account" body="Ask about plans, tell us about a problem, or ask a security question. We confirm your email address, then reply by email.">
          <a href="#contact-form" className={buttonVariants({ size: "lg", variant: "outline", className: "h-11 px-5" })}>
            Write to us
            <ArrowRight aria-hidden />
          </a>
        </Path>
        <Path icon={ShieldAlert} title="I found a security problem" body="Read the disclosure policy before you write. It says where to send the report and what to put in it.">
          <Link href="/docs/security" className={textLink}>
            Report a vulnerability
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </Path>
        <Path icon={BookOpen} title="I'd rather look it up" body="Setup, error codes and common questions are covered in the docs.">
          <Link href="/docs/get-started" className={textLink}>
            Get started
            <ArrowRight aria-hidden className="size-4" />
          </Link>
          <p className="text-sm text-muted-foreground">
            Or read{" "}
            <Link href="/docs/troubleshooting" className="font-medium text-foreground underline underline-offset-4">
              Troubleshooting
            </Link>{" "}
            and the{" "}
            <Link href="/docs/faq" className="font-medium text-foreground underline underline-offset-4">
              FAQ
            </Link>
            .
          </p>
        </Path>
      </ul>
    </section>
  );
}
