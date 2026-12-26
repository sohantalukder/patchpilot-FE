import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { VerifyCode } from "./verify-code";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const status = { email: "d•••@example.test", codeExpireTime: "2030-01-01T00:10:00Z", resendTime: "2000-01-01T00:00:00Z", resendsLeft: 3, attemptsLeft: 5 };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function stub(...answers: Response[]) {
  const calls: [string, RequestInit | undefined][] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => (calls.push([url, init]), answers.shift() ?? json(200, status))));
  return calls;
}

describe("VerifyCode", () => {
  it("says where the code went and submits once six digits are in", async () => {
    const calls = stub(json(200, status), json(400, { code: "invalid_code", detail: "That code isn't right. 4 tries left." }));
    render(<VerifyCode returnTo="/orgs/o1" />);
    expect(await screen.findByText("d•••@example.test")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Sign-in code"), { target: { value: "12 34-56" } });
    expect(await screen.findByText("That code isn't right. 4 tries left.")).toBeTruthy();
    expect(calls[1]).toEqual(["/api/v1/auth/email-code", expect.objectContaining({ method: "POST", body: JSON.stringify({ code: "123456" }) })]);
  });

  it("switches account through the provider's login form, not the remembered sign-in", async () => {
    stub(json(200, status));
    render(<VerifyCode returnTo="/orgs/o1" />);
    const link = await screen.findByRole("link", { name: "Use a different account" });
    expect(link.getAttribute("href")).toBe("/api/v1/auth/login?returnTo=%2Forgs%2Fo1&switchAccount=true");
  });

  it("sends a new code and offers to sign in again once the sign-in ends", async () => {
    const calls = stub(json(200, status), new Response(null, { status: 204 }), json(200, status), json(401, { code: "sign_in_again" }));
    render(<VerifyCode returnTo="https://evil.example/x" />);
    fireEvent.click(await screen.findByRole("button", { name: "Send a new code" }));
    expect(await screen.findByText(/A new code is on its way/)).toBeTruthy();
    expect(calls[1]?.[0]).toBe("/api/v1/auth/email-code/resend");
    fireEvent.change(screen.getByLabelText("Sign-in code"), { target: { value: "999999" } });
    const again = await screen.findByRole("link", { name: "Sign in again" });
    expect(again.getAttribute("href")).toBe("/api/v1/auth/login?returnTo=%2F");
    await waitFor(() => expect(screen.queryByLabelText("Sign-in code")).toBeNull());
  });
});
