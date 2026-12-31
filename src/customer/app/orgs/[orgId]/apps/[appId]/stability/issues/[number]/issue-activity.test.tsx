import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { IssueActivity } from "./issue-activity";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const me = "0194a000-0000-7000-8000-000000000001";
const other = "0194a000-0000-7000-8000-000000000002";
const issue = { number: 12, firstSeenTime: undefined, regressedTime: undefined };

describe("IssueActivity", () => {
  it("lists changes in words and comments as text, with Delete only on my own", async () => {
    reply("GetMe", ok({ identityId: me, email: "me@example.com" }));
    reply(
      "ListIssueActivity",
      ok({
        entries: [
          { id: "a1", kind: "assignee", actorId: me, actorName: "Asha", value: other, valueName: "Rafi" },
          { id: "a2", kind: "state", actorId: other, actorName: "Rafi", value: "resolved" },
          { id: "a3", kind: "priority", actorId: other, actorName: "", value: "low" },
          { id: "c1", kind: "comment", actorId: other, actorName: "Rafi", body: "<img src=x onerror=alert(1)>" },
          { id: "c2", kind: "comment", actorId: me, actorName: "Asha", body: "Mine" },
        ],
      }),
    );
    const { container } = renderWithClient(<IssueActivity orgId="o1" appId="a1" issue={issue} />);
    expect(await screen.findByText("Asha assigned it to Rafi")).toBeTruthy();
    expect(screen.getByText("Rafi resolved the issue")).toBeTruthy();
    expect(screen.getByText("A former member set the priority to low")).toBeTruthy();
    expect(screen.getByText("<img src=x onerror=alert(1)>")).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(1));
    reply("DeleteIssueComment", ok({ deleted: true }));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(bodies.DeleteIssueComment?.[0]).toEqual({ organizationId: "o1", appId: "a1", id: "c2" }));
  });

  it("posts a comment and keeps Comment off while the box is blank", async () => {
    reply("GetMe", ok({ identityId: me }));
    reply("ListIssueActivity", ok({ entries: [] }));
    reply("AddIssueComment", ok({ entry: { id: "c9", kind: "comment", actorId: me, body: "Looking" } }));
    renderWithClient(<IssueActivity orgId="o1" appId="a1" issue={issue} />);
    const button = await screen.findByRole("button", { name: "Comment" });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Add a comment"), { target: { value: "Looking" } });
    fireEvent.click(button);
    await waitFor(() => expect(bodies.AddIssueComment?.[0]).toEqual({ organizationId: "o1", appId: "a1", number: 12, body: "Looking" }));
  });
});
