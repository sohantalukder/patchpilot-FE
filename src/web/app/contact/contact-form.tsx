"use client";

import { buttonVariants } from "@patchpilot/ui/components/button";
import { Label } from "@patchpilot/ui/components/label";
import { TextField } from "@patchpilot/ui/text-field";
import { useSearchParams } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";

export const topics = [
  { value: "sales", label: "Plans and pricing" },
  { value: "support", label: "Help with PatchPilot" },
  { value: "security", label: "Security" },
  { value: "other", label: "Something else" },
];

type Fields = { name: string; email: string; topic: string; message: string };
type Errors = Partial<Record<keyof Fields, string>>;

const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/** Field errors in plain words; empty when the form can be sent. Mirrors customer-api's rules (ADR-0033). */
export function validate(f: Fields): Errors {
  const e: Errors = {};
  const name = f.name.trim();
  if (!name) e.name = "Enter your name.";
  else if (name.length > 100) e.name = "Use 100 characters or fewer.";
  if (!emailPattern.test(f.email.trim())) e.email = "Enter an email address like name@example.com.";
  if (!topics.some((t) => t.value === f.topic)) e.topic = "Choose what your message is about.";
  const message = f.message.trim();
  if (!message) e.message = "Enter your message.";
  else if ([...message].length > 5000) e.message = "Use 5,000 characters or fewer.";
  return e;
}

const fieldClass =
  "mt-2 block w-full max-w-md rounded-md border border-input bg-transparent px-3 text-base shadow-xs outline-none md:text-sm dark:bg-input/30 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20";

function failure(status: number): string {
  if (status === 429) return "You've sent several messages in the last hour. Try again later.";
  if (status === 400) return "Check the form and try again.";
  if (status === 502 || status === 503) return "The contact form isn't available right now. Try again in a few minutes.";
  return "Your message wasn't sent. Try again in a few minutes.";
}

/** The public contact form. It posts to this site's /api/contact; a filled hidden field marks a bot. A known `topic` is preselected. */
export function ContactForm({ topic = "" }: { topic?: string }) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<{ kind: "idle" | "sending" | "sent" } | { kind: "failed"; message: string }>({ kind: "idle" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const fields: Fields = { name: String(data.get("name") ?? ""), email: String(data.get("email") ?? ""), topic: String(data.get("topic") ?? ""), message: String(data.get("message") ?? "") };
    const found = validate(fields);
    setErrors(found);
    const first = (Object.keys(found) as (keyof Fields)[])[0];
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, email: fields.email.trim(), website: String(data.get("website") ?? "") }),
      });
      setState(res.status === 202 ? { kind: "sent" } : { kind: "failed", message: failure(res.status) });
    } catch {
      setState({ kind: "failed", message: failure(0) });
    }
  }

  if (state.kind === "sent") {
    return (
      <div role="status" className="max-w-xl rounded-lg border bg-card p-6">
        <h2 className="text-lg font-semibold">Check your email to confirm</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          We sent a link to the address you gave. Open it within 30 minutes and we&apos;ll read your message. No email after a few minutes? Check your spam folder, or send the form
          again.
        </p>
      </div>
    );
  }

  const note = (field: keyof Fields) =>
    errors[field] ? (
      <p id={`${id}-${field}-error`} className="mt-1.5 text-sm text-destructive">
        {errors[field]}
      </p>
    ) : null;
  return (
    <form ref={form} noValidate onSubmit={submit} className="max-w-xl space-y-6" aria-describedby={`${id}-required`}>
      <p id={`${id}-required`} className="text-sm text-muted-foreground">
        Every field is required.
      </p>
      <TextField label="Name" name="name" autoComplete="name" required maxLength={100} error={errors.name} />
      <TextField label="Email" name="email" type="email" autoComplete="email" required maxLength={254} error={errors.email} hint="We send a confirmation link here, and our reply." />
      <div>
        <Label htmlFor={`${id}-topic`}>Topic</Label>
        <select
          id={`${id}-topic`}
          name="topic"
          required
          defaultValue={topics.some((t) => t.value === topic) ? topic : ""}
          aria-invalid={errors.topic ? true : undefined}
          aria-describedby={errors.topic ? `${id}-topic-error` : undefined}
          className={`${fieldClass} h-9 py-1`}
        >
          <option value="" disabled>
            Choose a topic
          </option>
          {topics.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        {note("topic")}
      </div>
      <div>
        <Label htmlFor={`${id}-message`}>Message</Label>
        <textarea
          id={`${id}-message`}
          name="message"
          required
          maxLength={5000}
          rows={7}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? `${id}-message-error` : `${id}-message-hint`}
          className={`${fieldClass} max-w-xl py-2`}
        />
        {note("message") ?? (
          <p id={`${id}-message-hint`} className="mt-1.5 text-sm text-muted-foreground">
            Up to 5,000 characters. Don&apos;t include passwords, keys or other secrets.
          </p>
        )}
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-website`}>Leave this field empty</label>
        <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className={buttonVariants({ size: "lg" })} disabled={state.kind === "sending"}>
          {state.kind === "sending" ? "Sending…" : "Send message"}
        </button>
        {state.kind === "failed" ? (
          <p role="alert" className="text-sm text-destructive">
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}

/** The form with its topic taken from `?topic=` (links such as /support?topic=security). Render it inside a Suspense boundary. */
export function ContactFormFromUrl() {
  const topic = useSearchParams().get("topic") ?? "";
  return <ContactForm key={topic} topic={topic} />;
}
