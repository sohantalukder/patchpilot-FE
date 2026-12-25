import { describe, expect, it } from "vitest";

import { actionErrorMessage } from "./action-error";
import { testApi } from "./test-utils";
import { reply, resetApi } from "./test-utils";

async function failWith(code: string) {
  resetApi();
  reply("RemoveMember", { status: 400, body: { code, message: "internal: dial tcp 10.0.0.5" } });
  return testApi.organizations.removeMember({}).catch((e: unknown) => e);
}

describe("actionErrorMessage", () => {
  it("uses per-action copy first, then defaults, then a generic line", async () => {
    expect(actionErrorMessage(await failWith("failed_precondition"), { failed_precondition: "Keep an owner." })).toBe("Keep an owner.");
    expect(actionErrorMessage(await failWith("permission_denied"))).toBe("You don't have permission to do that.");
    expect(actionErrorMessage(await failWith("internal"))).toBe("Something went wrong. Try again.");
    expect(actionErrorMessage(await failWith("unavailable"), { other: "Couldn't save." })).toBe("Couldn't save.");
  });
});
