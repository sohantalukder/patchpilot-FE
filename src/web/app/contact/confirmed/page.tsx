import { buttonVariants } from "@patchpilot/ui/components/button";
import { CircleCheck, Link2Off } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { breadcrumbs } from "../../compare/breadcrumbs";
import { JsonLd } from "../../json-ld";

export const metadata: Metadata = {
  title: "Message confirmed",
  description: "The result of confirming a message sent from the PatchPilot contact form.",
  alternates: { canonical: "/contact/confirmed" },
  robots: { index: false },
};

/** Where the confirmation link lands: customer-api redirects here, with ?status=expired when the link didn't work. */
export default async function ConfirmedPage({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  const expired = (await searchParams).status === "expired";
  const Icon = expired ? Link2Off : CircleCheck;
  return (
    <>
      <JsonLd
        data={breadcrumbs([
          { name: "Support", path: "/support" },
          { name: "Confirmed", path: "/contact/confirmed" },
        ])}
      />
      <div className="mx-auto max-w-2xl rounded-xl border bg-card px-6 py-10 text-center sm:px-12 sm:py-14">
        <span className={`mx-auto grid size-14 place-items-center rounded-full border ${expired ? "bg-warning-soft text-warning" : "bg-success-soft text-success"}`}>
          <Icon aria-hidden className="size-7" />
        </span>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{expired ? "This link doesn't work" : "Thanks, we have your message"}</h1>
        <p className="mx-auto mt-4 max-w-lg text-base leading-7 text-pretty text-muted-foreground sm:text-lg sm:leading-8">
          {expired
            ? "The link has expired or was already used. Links work once, for 30 minutes. If you haven't confirmed your message yet, send the form again and use the new link."
            : "Your email address is confirmed, so your message is now with our team. We reply to that address by email."}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {expired ? (
            <Link href="/support#contact-form" className={buttonVariants({ size: "lg", className: "h-11 px-5" })}>
              Send the form again
            </Link>
          ) : null}
          <Link href="/support" className={buttonVariants({ size: "lg", variant: expired ? "outline" : "default", className: "h-11 px-5" })}>
            Back to Support
          </Link>
        </div>
      </div>
    </>
  );
}
