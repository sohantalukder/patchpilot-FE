import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi, unavailable } from "../../../../../test-utils";
import { SchemaList } from "./schema-list";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const keys = JSON.stringify([
  { key: "home.title", type: "string", default: "Welcome", maxLength: 80, description: "Headline" },
  { key: "maxItems", type: "int", default: 20, min: 1, max: 100 },
]);
const schema = { name: "app-config", major: 1, keysJson: keys, createTime: "2026-12-26T09:00:00Z" };

describe("SchemaList", () => {
  it("shows each key with its limits and the latest revision's value", async () => {
    reply("ListSchemas", ok({ schemas: [schema] }));
    reply("ListRevisions", ok({ revisions: [{ number: 4, platform: "PLATFORM_IOS", schema: { name: "app-config", major: 1 }, status: "DATA_REVISION_STATUS_DRAFT" }] }));
    reply("GetRevision", ok({ revision: { number: 4 }, config: [{ key: "maxItems", type: "int", valueJson: "60" }, { key: "home.title", type: "string", valueJson: '"Hi"' }] }));
    renderWithClient(<SchemaList orgId="o1" appId="a1" canWrite />);
    const card = await screen.findByRole("region", { name: "app-config@1" });
    expect(within(card).getByText(/values from Revision #4 \(iOS, draft\)/)).toBeTruthy();
    const row = within(card).getByRole("row", { name: /maxItems/ });
    expect(row.textContent).toContain("1 to 100");
    expect(await within(row).findByText("60")).toBeTruthy();
    expect(within(card).getByText("Hi")).toBeTruthy();
    expect(within(card).getByText("up to 80 bytes")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "New schema" }));
    expect(screen.getByRole("form", { name: "New schema" })).toBeTruthy();
  });

  it("says what a schema is when there is none, without a create button for readers", async () => {
    reply("ListSchemas", ok({}));
    reply("ListRevisions", ok({}));
    renderWithClient(<SchemaList orgId="o1" appId="a1" canWrite={false} />);
    expect(await screen.findByText("No schemas yet.")).toBeTruthy();
    expect(screen.getByText(/An owner, admin or developer can create one/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "New schema" })).toBeNull();
  });

  it("offers a retry when the schemas can't load", async () => {
    reply("ListSchemas", unavailable);
    reply("ListRevisions", ok({}));
    renderWithClient(<SchemaList orgId="o1" appId="a1" canWrite />);
    expect(await screen.findByRole("button", { name: /Try again/ })).toBeTruthy();
  });
});
