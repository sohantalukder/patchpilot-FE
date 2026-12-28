import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ContactForm, ContactFormFromUrl, validate } from "./contact-form";

const query = vi.hoisted(() => ({ value: "" }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(query.value) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function fill(values: { name?: string; email?: string; topic?: string; message?: string }) {
  if (values.name !== undefined) fireEvent.change(screen.getByLabelText("Name"), { target: { value: values.name } });
  if (values.email !== undefined) fireEvent.change(screen.getByLabelText("Email"), { target: { value: values.email } });
  if (values.topic !== undefined) fireEvent.change(screen.getByLabelText("Topic"), { target: { value: values.topic } });
  if (values.message !== undefined) fireEvent.change(screen.getByLabelText("Message"), { target: { value: values.message } });
}

const send = () => fireEvent.click(screen.getByRole("button", { name: "Send message" }));

describe("ContactForm", () => {
  it("shows each error next to its field and focuses the first one", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ContactForm />);
    fill({ email: "not an email" });
    send();
    const name = screen.getByLabelText("Name");
    expect(screen.getByText("Enter your name.").id).toBe(name.getAttribute("aria-describedby"));
    expect(name.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(name);
    expect(screen.getByText("Enter an email address like name@example.com.")).toBeTruthy();
    expect(screen.getByText("Choose what your message is about.").id).toBe(screen.getByLabelText("Topic").getAttribute("aria-describedby"));
    expect(screen.getByText("Enter your message.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps the honeypot out of reach of people and screen readers", () => {
    render(<ContactForm />);
    const trap = document.querySelector<HTMLInputElement>('input[name="website"]')!;
    expect(trap.tabIndex).toBe(-1);
    expect(trap.getAttribute("autocomplete")).toBe("off");
    expect(trap.closest('[aria-hidden="true"]')).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: "Leave this field empty" })).toBeNull();
  });

  it("sends the form and says to check email", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<ContactForm />);
    fill({ name: "Ada", email: " ada@example.com ", topic: "sales", message: "How much for 3 apps?" });
    send();
    expect(await screen.findByRole("status")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Check your email to confirm" })).toBeTruthy();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/contact");
    expect(JSON.parse(init.body as string)).toEqual({ name: "Ada", email: "ada@example.com", topic: "sales", message: "How much for 3 apps?", website: "" });
  });

  it("says when the form is refused or unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 429 })));
    render(<ContactForm />);
    fill({ name: "Ada", email: "ada@example.com", topic: "other", message: "Hi" });
    send();
    expect((await screen.findByRole("alert")).textContent).toContain("several messages in the last hour");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 503 })));
    send();
    await vi.waitFor(() => expect(screen.getByRole("alert").textContent).toContain("isn't available right now"));
  });
});

describe("validate", () => {
  it("applies the API's limits", () => {
    expect(validate({ name: "A", email: "a@b.co", topic: "security", message: "x" })).toEqual({});
    expect(validate({ name: "a".repeat(101), email: "a@b", topic: "jobs", message: "é".repeat(5001) })).toEqual({
      name: "Use 100 characters or fewer.",
      email: "Enter an email address like name@example.com.",
      topic: "Choose what your message is about.",
      message: "Use 5,000 characters or fewer.",
    });
  });

  it("preselects a known topic from ?topic= and ignores anything else", () => {
    const topic = () => (screen.getByLabelText("Topic") as HTMLSelectElement).value;
    query.value = "topic=security";
    render(<ContactFormFromUrl />);
    expect(topic()).toBe("security");
    cleanup();
    query.value = "topic=admin";
    render(<ContactFormFromUrl />);
    expect(topic()).toBe("");
    cleanup();
    render(<ContactForm topic="sales" />);
    expect(topic()).toBe("sales");
  });
});
