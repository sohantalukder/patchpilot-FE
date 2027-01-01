import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { inAppFiles, IssueCode } from "./issue-code";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const event = {
  id: "e1",
  platform: "android",
  appVersion: "4.2.0",
  appBuild: "412",
  exceptions: [
    {
      type: "CheckoutError",
      frames: [
        { file: "dart:async/zone.dart", inApp: false },
        { file: "package:shop/checkout/service.dart", inApp: true },
      ],
    },
  ],
} as never;
const github = { kind: "github", url: "https://github.com/acme/shop", projectId: "", issueTypeId: "" };
const commit = { sha: "3f9a1c0b7d2e3f9a1c0b7d2e3f9a1c0b7d2e3f9a", author: "Dana Lee", subject: "Retry submit", files: [] };

function show(canManage = true) {
  return renderWithClient(<IssueCode orgId="o1" appId="a1" number={8} event={event} trackers={[github as never]} title="CheckoutError: declined" canManage={canManage} assigneeId="" />);
}

describe("IssueCode", () => {
  it("asks with the event's build and in-app files, and shows suspects, the owner and links", async () => {
    expect(inAppFiles(event)).toEqual(["package:shop/checkout/service.dart"]);
    reply(
      "GetIssueCode",
      ok({
        hasCommits: true,
        suspects: [{ commit, frame: 0, file: "lib/checkout/service.dart" }],
        ownerId: "m2",
        ownerName: "Dana Lee",
        ownerRule: "path:lib/checkout/**",
        links: [{ id: "l1", url: "https://github.com/acme/shop/issues/981", createdByName: "Sam" }],
      }),
    );
    reply("SetIssueAssignee", ok({}));
    show();
    expect(await screen.findByText("Retry submit")).toBeTruthy();
    expect(bodies.GetIssueCode?.[0]).toEqual({ organizationId: "o1", appId: "a1", number: 8, platform: "android", appVersion: "4.2.0", appBuild: "412", files: ["package:shop/checkout/service.dart"], type: "CheckoutError" });
    expect(screen.getByText("3f9a1c0")).toBeTruthy();
    expect(screen.getByText("path:lib/checkout/**")).toBeTruthy();
    expect(screen.getByText("linked by Sam")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Create GitHub issue/ }).getAttribute("href")).toMatch(/^https:\/\/github\.com\/acme\/shop\/issues\/new\?title=CheckoutError%3A\+declined&body=/);
    fireEvent.click(screen.getByRole("button", { name: "Assign to Dana Lee" }));
    await waitFor(() => expect(bodies.SetIssueAssignee?.[0]).toEqual({ organizationId: "o1", appId: "a1", numbers: [8], assigneeId: "m2" }));
  });

  it("links and removes tracker issues", async () => {
    reply("GetIssueCode", ok({ hasCommits: false, links: [{ id: "l1", url: "https://jira.example/PROJ-1", createdByName: "Sam" }] }));
    reply("AddIssueLink", ok({ id: "l2", url: "https://github.com/acme/shop/issues/9" }));
    reply("RemoveIssueLink", ok({}));
    show();
    expect(await screen.findByText(/No commits were uploaded for 4.2.0 \(412\)/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Link an issue"), { target: { value: " https://github.com/acme/shop/issues/9 " } });
    fireEvent.click(screen.getByRole("button", { name: "Link" }));
    await waitFor(() => expect(bodies.AddIssueLink?.[0]).toEqual({ organizationId: "o1", appId: "a1", number: 8, url: "https://github.com/acme/shop/issues/9" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove link https://jira.example/PROJ-1" }));
    await waitFor(() => expect(bodies.RemoveIssueLink?.[0]).toEqual({ organizationId: "o1", appId: "a1", number: 8, id: "l1" }));
  });

  it("shows links without changes to people who can't triage", async () => {
    reply("GetIssueCode", ok({ hasCommits: true, links: [] }));
    show(false);
    expect(await screen.findByText("No commit of this build changed a file in this stack.")).toBeTruthy();
    expect(screen.queryByLabelText("Link an issue")).toBeNull();
    expect(screen.getByText(/No ownership rule matches/)).toBeTruthy();
  });
});
