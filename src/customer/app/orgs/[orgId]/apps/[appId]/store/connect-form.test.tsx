import { Platform } from "@patchpilot/api/customer";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { ConnectForm } from "./connect-form";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const secret = "MIIEvQIBADANBgkqhkiG9w0BAQEFAASC-secret-body";
const keyJson = JSON.stringify({ type: "service_account", client_email: "ci@shop.iam.gserviceaccount.com", private_key: `-----BEGIN PRIVATE KEY-----\n${secret}\n-----END PRIVATE KEY-----\n` });

function pick(label: RegExp, name: string, body: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { files: [new File([body], name)] } });
}

describe("ConnectForm", () => {
  it("sends the Play key once and never renders it", async () => {
    reply("ConnectStore", ok({ connection: { platform: "PLATFORM_ANDROID", status: "unchecked", credentialHint: "ci@shop.iam.gserviceaccount.com" } }));
    const onDone = vi.fn();
    const { container } = renderWithClient(<ConnectForm orgId="o1" appId="a1" platform={Platform.ANDROID} onDone={onDone} />);
    pick(/Service account key/, "key.json", keyJson);
    fireEvent.click(screen.getByRole("button", { name: "Save key" }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    const sent = bodies.ConnectStore?.[0] as { platform: string; play: { serviceAccountJson: string } };
    expect(sent.platform).toBe("PLATFORM_ANDROID");
    expect(atob(sent.play.serviceAccountJson)).toBe(keyJson);
    expect(container.innerHTML).not.toContain(secret);
    expect((screen.getByLabelText(/Service account key/) as HTMLInputElement).value).toBe("");
  });

  it("checks the file and the iOS IDs before sending", async () => {
    renderWithClient(<ConnectForm orgId="o1" appId="a1" platform={Platform.IOS} onDone={() => {}} />);
    pick(/API key/, "AuthKey.p8", "not a key");
    fireEvent.click(screen.getByRole("button", { name: "Save key" }));
    expect(await screen.findByText(/isn't a .p8 key/)).toBeTruthy();
    expect(screen.getByText("Enter the key ID.")).toBeTruthy();
    expect(bodies.ConnectStore).toBeUndefined();
  });

  it("says when this server can't save keys", async () => {
    reply("ConnectStore", { status: 400, body: { code: "failed_precondition", message: "failed precondition" } });
    renderWithClient(<ConnectForm orgId="o1" appId="a1" platform={Platform.ANDROID} onDone={() => {}} />);
    pick(/Service account key/, "key.json", keyJson);
    fireEvent.click(screen.getByRole("button", { name: "Save key" }));
    expect(await screen.findByText(/Saving store keys is off on this server/)).toBeTruthy();
  });
});
