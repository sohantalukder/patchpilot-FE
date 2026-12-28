import type { Metadata } from "next";

import { breadcrumbs } from "../compare/breadcrumbs";
import { JsonLd } from "../json-ld";
import { ContactSection } from "./contact-section";
import { PopularAnswers } from "./popular-answers";
import { SupportHero } from "./support-hero";
import { SupportPaths } from "./support-paths";

const description = "Get help with PatchPilot: open a ticket in the console, write to us if you have no account, report a security problem, or find the answer in the docs.";

export const metadata: Metadata = {
  title: "Support",
  description,
  alternates: { canonical: "/support" },
  openGraph: { title: "Support", description, url: "/support" },
};

const expectations = [
  { term: "Form replies", detail: "By email, to the address you confirmed." },
  { term: "Ticket replies", detail: "On the Support page in the console. Ticket emails aren't switched on, so check there." },
  { term: "Response time", detail: "There is no service level agreement and no promised response time." },
];

/** The public support hub: ways to get help, popular docs answers, the contact form and what to expect from a reply. */
export default function SupportPage() {
  return (
    <>
      <JsonLd data={breadcrumbs([{ name: "Support", path: "/support" }])} />
      <SupportHero />
      <SupportPaths />
      <PopularAnswers />
      <ContactSection />
      <section aria-labelledby="expect-heading" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <h2 id="expect-heading" className="text-3xl font-semibold tracking-tight text-balance">
          What to expect
        </h2>
        <dl className="mt-8 grid gap-px overflow-hidden rounded-xl border bg-border md:grid-cols-3">
          {expectations.map((e) => (
            <div key={e.term} className="bg-background p-6">
              <dt className="text-sm font-semibold">{e.term}</dt>
              <dd className="mt-2 text-sm leading-6 text-muted-foreground">{e.detail}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
