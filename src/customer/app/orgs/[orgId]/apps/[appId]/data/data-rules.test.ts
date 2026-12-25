import { DataRevisionStatus, Platform, Role, type DataRevision } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { refused, reply, resetApi, testApi } from "../../../../../test-utils";
import { canWriteData, deployCommand, isDraft, refusalField, signCommand } from "./data-rules";

const revision = { number: 3, platform: Platform.ANDROID, schema: { name: "app-config", major: 2 }, status: DataRevisionStatus.SIGNED } as DataRevision;

async function refusal(detail: string) {
  resetApi();
  reply("CreateRevisionDraft", refused("invalid_argument", detail));
  return testApi.data.createRevisionDraft({}).catch((e: unknown) => e);
}

describe("data rules", () => {
  it("lets owners, admins and developers write; everyone else reads", () => {
    expect([Role.OWNER, Role.ADMIN, Role.DEVELOPER].every(canWriteData)).toBe(true);
    expect([Role.RELEASE_MANAGER, Role.APPROVER, Role.QA, Role.VIEWER, Role.BILLING].some(canWriteData)).toBe(false);
  });

  it("hands off to the CLI with its exact commands", () => {
    expect(signCommand(3)).toBe("patchpilot data sign 3 --key <content key>");
    expect(deployCommand(revision)).toBe("patchpilot deploy create --track data --revision 3 --schema app-config@2 --channel <channel> --max-percent <percent>");
    expect(isDraft(revision)).toBe(false);
  });

  it("finds the key a refusal names, in each form the API writes", async () => {
    expect(refusalField(await refusal("invalid argument: maxItems: below the minimum 3"), ["max", "maxItems"])).toEqual({ name: "maxItems", message: "Below the minimum 3." });
    expect(refusalField(await refusal('invalid argument: key "title": a default is required'), ["title"])).toEqual({ name: "title", message: "A default is required." });
    expect(refusalField(await refusal('invalid argument: "extra" is not a key of this schema'), ["extra"]).name).toBe("extra");
    expect(refusalField(await refusal("invalid argument: flags must be a JSON array"), ["maxItems"])).toEqual({ message: "Flags must be a JSON array." });
    expect(refusalField(new Error("offline"), ["maxItems"])).toEqual({});
  });
});
