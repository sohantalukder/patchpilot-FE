import { createCustomerApi } from "@patchpilot/api/customer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

// jsdom lacks the pointer-capture, scroll and resize APIs Radix Select and Checkbox call.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

/** Opens a shadcn Select from its trigger (Radix opens on keyboard in jsdom). */
export function openSelect(trigger: HTMLElement) {
  fireEvent.keyDown(trigger, { key: "Enter" });
}

/** Opens a shadcn Select and picks the option with this name. */
export async function choose(trigger: HTMLElement, option: string) {
  openSelect(trigger);
  fireEvent.keyDown(await screen.findByRole("option", { name: option }), { key: "Enter" });
}

type Reply = { status: number; body: unknown };

const replies = new Map<string, Reply[]>();

/** RPC method names called so far, e.g. "GetMe", in order. */
export const calls: string[] = [];

/** Decoded JSON request bodies by RPC method name, in order. */
export const bodies: Record<string, unknown[]> = {};

/** Queues JSON replies for an RPC method; the last one repeats. */
export function reply(method: string, ...queued: Reply[]) {
  replies.set(method, queued);
}

/** A success in the API's response model (ADR-0018): body becomes `data`. */
export const ok = (body: unknown = {}): Reply => ({ status: 200, body: { data: body, meta: { requestId: "req-test" } } });
export const signedOut: Reply = { status: 401, body: { code: "unauthenticated", message: "sign-in required" } };
export const unavailable: Reply = { status: 503, body: { code: "unavailable", message: "dial tcp 10.0.0.5:5432: refused" } };

/** A refusal carrying the API's problem detail (ADR-0018), encoded as the common.v1.Problem the API attaches. */
export function refused(code: string, detail: string): Reply {
  const text = new TextEncoder().encode(detail);
  // Problem.detail is field 5 (length-delimited); short details fit a one-byte length.
  const value = btoa(String.fromCharCode(0x2a, text.length, ...text)).replace(/=+$/, "");
  return { status: code === "invalid_argument" ? 400 : 409, body: { code, message: detail, details: [{ type: "common.v1.Problem", value }] } };
}

export function resetApi() {
  replies.clear();
  calls.length = 0;
  for (const k of Object.keys(bodies)) delete bodies[k];
}

/** The real customer client over a fake fetch, so screens see genuine Connect errors. */
export const testApi = createCustomerApi("/api", async (input, init) => {
  const method = String(input).split("/").pop() ?? "";
  calls.push(method);
  // ArrayBuffer.isView, not instanceof: the body is a Uint8Array from another realm (Node vs jsdom).
  const raw = ArrayBuffer.isView(init?.body) ? new TextDecoder().decode(init.body as Uint8Array) : init?.body;
  (bodies[method] ??= []).push(typeof raw === "string" ? JSON.parse(raw) : undefined);
  const queue = replies.get(method) ?? [{ status: 501, body: { code: "unimplemented", message: method } }];
  const next = queue.length > 1 ? queue.shift()! : queue[0]!;
  return new Response(JSON.stringify(next.body), { status: next.status, headers: { "Content-Type": "application/json" } });
});

export function renderWithClient(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}
