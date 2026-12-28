import { MailCheck, MessageSquareReply, Send, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { ContactForm, ContactFormFromUrl } from "../contact/contact-form";

const steps: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Send, title: "Send the form", body: "Tell us who you are and what you need." },
  { icon: MailCheck, title: "Confirm your email", body: "We email you a link. Open it within 30 minutes; the team sees your message only after that." },
  { icon: MessageSquareReply, title: "We reply by email", body: "The answer goes to the address you confirmed." },
];

function NextSteps() {
  return (
    <aside aria-labelledby="next-heading" className="rounded-xl border bg-muted/40 p-6 sm:p-7 lg:self-start">
      <h3 id="next-heading" className="text-base font-semibold">
        What happens next
      </h3>
      <ol className="mt-6">
        {steps.map((s, i) => (
          <li key={s.title} className="relative flex gap-4 pb-7 last:pb-0">
            {i < steps.length - 1 ? <span aria-hidden className="absolute top-10 bottom-1 left-[19px] w-px bg-border" /> : null}
            <span className="grid size-10 shrink-0 place-items-center rounded-full border bg-card text-info">
              <s.icon aria-hidden className="size-4" />
            </span>
            <div className="pt-2">
              <p className="text-sm font-semibold">{s.title}</p>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-7 border-t pt-5 text-sm leading-6 text-muted-foreground">
        <p className="font-medium text-foreground">What we keep</p>
        <p className="mt-1">
          Your name, email address and message, and a hash of your network address that we delete after 30 days. If you don&apos;t confirm your email, we delete the message after 3
          days. Once we close the conversation, we keep it for 12 months, then delete it.
        </p>
      </div>
    </aside>
  );
}

/** The contact form for people without an account (ADR-0033), beside the three steps that follow sending it. */
export function ContactSection() {
  return (
    <section id="contact-form" aria-labelledby="contact-heading" className="scroll-mt-20 border-y bg-card">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16 lg:py-20">
        <div>
          <h2 id="contact-heading" className="text-3xl font-semibold tracking-tight text-balance">
            Write to us
          </h2>
          <p className="mt-3 max-w-xl text-base leading-7 text-pretty text-muted-foreground">
            For questions about plans, a problem you can&apos;t sign in to report, or anything else. Reporting a bug? Check{" "}
            <Link href="/docs/support#report" className="font-medium text-foreground underline underline-offset-4">
              what to include in a report
            </Link>{" "}
            first.
          </p>
          <div className="mt-8">
            <Suspense fallback={<ContactForm />}>
              <ContactFormFromUrl />
            </Suspense>
          </div>
        </div>
        <NextSteps />
      </div>
    </section>
  );
}
