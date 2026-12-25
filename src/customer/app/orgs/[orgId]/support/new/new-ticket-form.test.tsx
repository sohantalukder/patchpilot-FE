import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../test-utils";
import { NewTicketForm } from "./new-ticket-form";

const pushed = vi.hoisted(() => [] as string[]);
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: (href: string) => pushed.push(href) }) }));
vi.mock("../../../../api", async () => ({ api: (await import("../../../../test-utils")).testApi }));

const puts: { url: string; body: unknown }[] = [];
beforeEach(() => {
  resetApi();
  pushed.length = 0;
  puts.length = 0;
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    puts.push({ url, body: init.body });
    return new Response(null, { status: url.includes("refuse") ? 403 : 200 });
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function fill() {
  fireEvent.change(screen.getByLabelText("Subject"), { target: { value: "Rollout stuck" } });
  fireEvent.change(screen.getByLabelText("Message"), { target: { value: "It paused at 10%." } });
}

const pick = (...files: File[]) => fireEvent.change(screen.getByLabelText("Attach files"), { target: { files } });

describe("NewTicketForm", () => {
  it("opens the ticket, uploads each file and opens the thread", async () => {
    reply("CreateTicket", ok({ number: 7, messageId: "m1" }));
    reply("CreateAttachmentUpload", ok({ attachment: { id: "att1", state: "pending" }, upload: { url: "https://storage.test/put", headers: { "Content-Length": "4" } } }));
    reply("CompleteAttachment", ok({ attachment: { id: "att1", state: "pending" } }));
    renderWithClient(<NewTicketForm orgId="o1" />);
    fill();
    pick(new File(["\x89PNG"], "shot.png", { type: "image/png" }));
    expect(screen.getByText("Ready to send")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Open ticket" }));
    await vi.waitFor(() => expect(pushed).toEqual(["/orgs/o1/support/7"]));
    expect(bodies.CreateTicket?.[0]).toEqual({ organizationId: "o1", subject: "Rollout stuck", body: "It paused at 10%." });
    expect(bodies.CreateAttachmentUpload?.[0]).toMatchObject({ organizationId: "o1", number: 7, messageId: "m1", fileName: "shot.png", contentType: "image/png", sizeBytes: "5" });
    expect((bodies.CreateAttachmentUpload?.[0] as { sha256: string }).sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(puts.map((p) => p.url)).toEqual(["https://storage.test/put"]);
    expect(bodies.CompleteAttachment?.[0]).toEqual({ organizationId: "o1", number: 7, attachmentId: "att1" });
  });

  it("refuses files it can't send before anything is uploaded", () => {
    renderWithClient(<NewTicketForm orgId="o1" />);
    pick(new File(["MZ"], "tool.exe"));
    expect(screen.getByRole("alert").textContent).toBe("Not added: tool.exe isn't a type we accept.");
    expect(screen.queryByText("tool.exe")).toBeNull();
  });

  it("keeps the ticket and says which files weren't attached when an upload fails", async () => {
    reply("CreateTicket", ok({ number: 8, messageId: "m1" }));
    reply("CreateAttachmentUpload", ok({ attachment: { id: "att1" }, upload: { url: "https://storage.test/refuse", headers: {} } }));
    renderWithClient(<NewTicketForm orgId="o1" />);
    fill();
    pick(new File(["log line"], "app.log"));
    fireEvent.click(screen.getByRole("button", { name: "Open ticket" }));
    expect(await screen.findByText("Not attached")).toBeTruthy();
    expect(screen.getByText("app.log: the upload didn't go through; try again")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open the ticket" }).getAttribute("href")).toBe("/orgs/o1/support/8");
    expect(pushed).toEqual([]);
    expect(bodies.CompleteAttachment).toBeUndefined();
  });

  it("shows a refused ticket and stays on the form", async () => {
    reply("CreateTicket", { status: 400, body: { code: "invalid_argument", message: "the subject must be 3 to 200 characters" } });
    renderWithClient(<NewTicketForm orgId="o1" />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Open ticket" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(pushed).toEqual([]);
  });
});
