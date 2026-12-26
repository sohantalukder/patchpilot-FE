import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../test-utils";
import { RegisterAppForm } from "./register-app-form";

vi.mock("../../api", async () => ({ api: (await import("../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function fill() {
  fireEvent.change(screen.getByLabelText("App name"), { target: { value: "Shop" } });
  fireEvent.change(screen.getByLabelText("Application ID"), { target: { value: "com.example.shop" } });
  fireEvent.change(screen.getByLabelText("Bundle ID"), { target: { value: "com.example.shop" } });
}

describe("RegisterAppForm", () => {
  it("registers React Native by default and shows the store build steps", async () => {
    reply("CreateApp", ok({ app: { id: "a1", name: "Shop", slug: "shop", framework: "FRAMEWORK_REACT_NATIVE", platforms: [{ platform: "PLATFORM_ANDROID" }, { platform: "PLATFORM_IOS" }] } }));
    renderWithClient(<RegisterAppForm orgId="o1" onClose={() => {}} />);
    expect((screen.getByRole("radio", { name: /React Native/ }) as HTMLInputElement).checked).toBe(true);
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Register app" }));
    expect(await screen.findByText(/release register --platform android[\s\S]*release register --platform ios/)).toBeTruthy();
    expect(bodies.CreateApp?.[0]).toMatchObject({ framework: "FRAMEWORK_REACT_NATIVE" });
    expect(screen.getByRole("link", { name: /React Native data SDK guide/ }).getAttribute("href")).toMatch(/\/docs\/sdk\/react-native-data$/);
    expect(screen.getByRole("link", { name: "Open Shop" }).getAttribute("href")).toBe("/orgs/o1/apps/a1");
  });

  it("sends the chosen framework and shows the Data steps, the Data page and the SDK guide", async () => {
    reply("CreateApp", ok({ app: { id: "a1", name: "Shop", slug: "shop", framework: "FRAMEWORK_FLUTTER" } }));
    renderWithClient(<RegisterAppForm orgId="o1" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("radio", { name: /Flutter/ }));
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Register app" }));
    expect(await screen.findByText(/patchpilot data schema create/)).toBeTruthy();
    expect(bodies.CreateApp?.[0]).toMatchObject({ framework: "FRAMEWORK_FLUTTER" });
    expect(screen.queryByText(/release register/)).toBeNull();
    expect(screen.getByText(/patchpilot data embed/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open Data" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/data");
    expect(screen.getByRole("link", { name: /Flutter SDK guide/ }).getAttribute("href")).toMatch(/\/docs\/sdk\/flutter$/);
  });
});
