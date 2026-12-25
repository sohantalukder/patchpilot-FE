import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, calls, choose, ok, refused, renderWithClient, reply, resetApi } from "../../../../../test-utils";
import { SchemaForm } from "./schema-form";

vi.mock("../../../../../api", async () => ({ api: (await import("../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("SchemaForm", () => {
  it("checks the name and each key's default against its limits before sending anything", async () => {
    renderWithClient(<SchemaForm orgId="o1" appId="a1" onDone={() => {}} />);
    type("Name", "App Config");
    type("Key 1 name", "maxItems");
    await choose(screen.getByLabelText("Key 1 type"), "Integer");
    type("Max", "100");
    type("Key 1 default", "500");
    fireEvent.click(screen.getByRole("button", { name: /^Create / }));
    expect(screen.getByText(/Lowercase letters, digits and -/)).toBeTruthy();
    expect(within(screen.getByRole("group", { name: "Key 1" })).getByText("At most 100.")).toBeTruthy();
    expect(calls).toEqual([]);
  });

  it("creates the schema with exact values, then closes", async () => {
    reply("CreateSchema", ok({ schema: { name: "app-config", major: 2, keysJson: "[]" } }));
    const done = vi.fn();
    renderWithClient(<SchemaForm orgId="o1" appId="a1" onDone={done} />);
    type("Name", "app-config");
    type("Major", "2");
    type("Key 1 name", "home.title");
    type("Key 1 default", "Welcome");
    type("Description", "Home headline");
    fireEvent.click(screen.getByRole("button", { name: "Add key" }));
    type("Key 2 name", "limit");
    await choose(screen.getByLabelText("Key 2 type"), "Integer");
    type("Key 2 default", "9223372036854775807");
    fireEvent.click(screen.getByRole("button", { name: "Create app-config@2" }));
    await vi.waitFor(() => expect(done).toHaveBeenCalled());
    expect(bodies.CreateSchema?.[0]).toEqual({
      organizationId: "o1",
      appId: "a1",
      schema: { name: "app-config", major: 2 },
      keysJson: '[{"key":"home.title","type":"string","default":"Welcome","description":"Home headline"},{"key":"limit","type":"int","default":9223372036854775807}]',
    });
  });

  it("puts the API's refusal at the key it names, and other refusals under the form", async () => {
    reply("CreateSchema", refused("invalid_argument", 'invalid argument: key "home.title": a description is at most 500 bytes'), refused("already_exists", "conflict: app-config@1 already exists; schemas never change, create a new major"));
    renderWithClient(<SchemaForm orgId="o1" appId="a1" onDone={() => {}} />);
    type("Name", "app-config");
    type("Key 1 name", "home.title");
    fireEvent.click(screen.getByRole("button", { name: "Create app-config@1" }));
    expect(await within(screen.getByRole("group", { name: "Key 1" })).findByText("A description is at most 500 bytes.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Create app-config@1" }));
    expect((await screen.findByRole("alert")).textContent).toBe("App-config@1 already exists; schemas never change, create a new major");
  });
});
