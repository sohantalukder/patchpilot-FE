import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, calls, ok, refused, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { flagErrors, newFlag, type FlagDraft } from "./flag-model";
import { RevisionForm } from "./revision-form";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  reply("GetApp", ok({ app: { id: "a1", name: "Shop", platforms: [{ platform: "PLATFORM_ANDROID" }] } }));
  reply("ListSchemas", ok({ schemas: [{ name: "app-config", major: 1, keysJson }] }));
  reply("ListResources", ok({ resources: [{ id: "res1", contentType: "image/png", sha256: "cd".repeat(32), sizeBytes: "1024", status: "verified" }] }));
});
afterEach(cleanup);

const keys = [
  { key: "maxItems", type: "int", default: 20, min: 1, max: 100 },
  { key: "theme", type: "string", default: "light", enum: ["light", "dark"] },
  { key: "big", type: "int", default: 0 },
];
// The API writes int64 defaults as exact JSON numbers, past what JSON.stringify can make from a JS number.
const keysJson = JSON.stringify(keys).replace('"default":0', '"default":9223372036854775807');
const flags: FlagDraft[] = [{ ...newFlag(), key: "dark_mode", seed: "seed-dark-mode-001" }];
const show = (f = flags) => renderWithClient(<RevisionForm orgId="o1" appId="a1" flags={f} flagsValid={Object.keys(flagErrors(f)).length === 0} onEditFlags={() => {}} />);
const draft = () => fireEvent.click(screen.getByRole("button", { name: "Draft revision" }));

describe("RevisionForm", () => {
  it("starts from the latest revision's values, checks them, and drafts with the flags and placed resources", async () => {
    reply("ListRevisions", ok({ revisions: [{ number: 2, platform: "PLATFORM_ANDROID", schema: { name: "app-config", major: 1 } }] }));
    reply("GetRevision", ok({ revision: { number: 2 }, config: [{ key: "maxItems", type: "int", valueJson: "40" }] }));
    reply("CreateRevisionDraft", ok({ revision: { number: 3, status: "DATA_REVISION_STATUS_DRAFT" } }));
    show();
    expect(await screen.findByText("Starting from Revision #2.")).toBeTruthy();
    const max = (await screen.findByDisplayValue("40")) as HTMLInputElement;
    expect(screen.getByText(/1 flag from the Flags tab: dark_mode\./)).toBeTruthy();
    fireEvent.change(max, { target: { value: "150" } });
    draft();
    expect(screen.getByText("At most 100.")).toBeTruthy();
    expect(calls).not.toContain("CreateRevisionDraft");
    fireEvent.change(max, { target: { value: "50" } });
    fireEvent.click(screen.getByRole("checkbox"));
    draft();
    expect(screen.getByText("A relative path such as img/logo.png.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Path in the revision"), { target: { value: "img/logo.png" } });
    draft();
    expect(await screen.findByText("Revision #3 drafted. Waiting for signature.")).toBeTruthy();
    expect(screen.getByText("patchpilot data sign 3 --key <content key>")).toBeTruthy();
    const sent = bodies.CreateRevisionDraft?.[0] as Record<string, unknown>;
    expect(sent).toMatchObject({ organizationId: "o1", appId: "a1", platform: "PLATFORM_ANDROID", schema: { name: "app-config", major: 1 }, resources: [{ resourceId: "res1", path: "img/logo.png" }] });
    expect(sent.valuesJson).toBe('{"maxItems":50,"theme":"light","big":9223372036854775807}');
    expect(JSON.parse(sent.flagsJson as string)[0].key).toBe("dark_mode");
  });

  it("shows the API's refusal at the value it names", async () => {
    reply("ListRevisions", ok({}));
    reply("CreateRevisionDraft", refused("invalid_argument", "invalid argument: theme: not one of the allowed values"));
    show([]);
    expect(await screen.findByText("Starting from the schema's defaults.")).toBeTruthy();
    expect(screen.getByText(/No flags\./)).toBeTruthy();
    draft();
    expect(await screen.findByText("Not one of the allowed values.")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("won't draft while the flags have problems", async () => {
    reply("ListRevisions", ok({}));
    show([{ ...newFlag(), key: "" }]);
    expect(await screen.findByText(/The flags have problems/)).toBeTruthy();
    expect((screen.getByRole("button", { name: "Draft revision" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
