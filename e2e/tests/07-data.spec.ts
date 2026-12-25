import { expect, test, type Locator, type Page } from "@playwright/test";

import { as } from "../lib/actors";
import { rpc, rpcData } from "../lib/auth";
import { customers, urls } from "../lib/env";
import { fixtures } from "../lib/fixtures";
import { cliForApp } from "../lib/ship";

// Signed data (P10): schemas, flag rules with the local preview, a resource upload and a draft that waits for the
// CLI's signature, then the read-only view of a member without data.write. One schema per run (they never change).

async function choose(scope: Page | Locator, label: string, option: string) {
  await scope.getByRole("combobox", { name: label, exact: true }).click();
  const page = "page" in scope ? scope.page() : scope;
  await page.getByRole("option", { name: option, exact: true }).click();
}

test("an owner creates a schema, edits flag rules, uploads a resource and drafts a revision that waits for its signature", async ({ browser }) => {
  const f = fixtures();
  const owner = await as(browser, "owner");
  const schema = `cfg-${f.stamp}`;
  await owner.goto(`${urls.customer}/orgs/${f.gate.id}/apps/${f.app.id}/data`);
  await expect(owner.getByRole("tab", { name: "Config", selected: true })).toBeVisible();

  // Config: a schema with a bounded integer; the default is checked against its own limits before saving.
  await owner.getByRole("button", { name: "New schema" }).click();
  const form = owner.getByRole("form", { name: "New schema" });
  await form.getByLabel("Name", { exact: true }).fill(schema);
  const key1 = form.getByRole("group", { name: "Key 1" });
  await key1.getByLabel("Key 1 name").fill("home.title");
  await key1.getByLabel("Key 1 default").fill("Welcome");
  await form.getByRole("button", { name: "Add key" }).click();
  const key2 = form.getByRole("group", { name: "Key 2" });
  await key2.getByLabel("Key 2 name").fill("maxItems");
  await choose(key2, "Key 2 type", "Integer");
  await key2.getByLabel("Min").fill("1");
  await key2.getByLabel("Max").fill("100");
  await key2.getByLabel("Key 2 default").fill("500");
  await form.getByRole("button", { name: `Create ${schema}@1` }).click();
  await expect(key2.getByText("At most 100.")).toBeVisible();
  await key2.getByLabel("Key 2 default").fill("20");
  await form.getByRole("button", { name: `Create ${schema}@1` }).click();
  const card = owner.getByRole("region", { name: `${schema}@1` });
  await expect(card).toBeVisible();
  await expect(card.getByRole("row", { name: /maxItems/ })).toContainText("1 to 100");

  // Flags: a rule for Android and a split that has to add up to 100%, checked by the local preview.
  await owner.getByRole("tab", { name: "Flags" }).click();
  await expect(owner).toHaveURL(/\?tab=flags$/);
  await owner.getByRole("button", { name: "Add flag" }).click();
  await owner.getByLabel("Flag key").fill("checkout.v2");
  await owner.getByRole("button", { name: "Add rule" }).click();
  const rule1 = owner.getByRole("group", { name: "Rule 1 of checkout.v2" });
  await choose(rule1, "Variant", "on");
  await owner.getByRole("button", { name: "Add rule" }).click();
  const rule2 = owner.getByRole("group", { name: "Rule 2 of checkout.v2" });
  await rule2.getByRole("button", { name: "Remove condition 1 of Rule 2 of checkout.v2" }).click();
  await choose(rule2, "Serve", "A percentage split");
  await rule2.getByLabel("Part 1 percent").fill("60");
  await rule2.getByLabel("Part 2 percent").fill("30");
  await expect(rule2.getByText("The parts add up to 90%; they must add up to 100%.")).toBeVisible();
  const preview = owner.locator("#preview");
  await expect(preview.getByText("Fix the flags above to see what this device would get.")).toBeVisible();
  await rule2.getByLabel("Part 2 percent").fill("40");
  await expect(preview.getByRole("row", { name: /checkout\.v2/ })).toContainText("Rule 1 matches");
  await expect(preview.getByRole("row", { name: /checkout\.v2/ })).toContainText("on");
  await choose(preview, "Platform", "iOS");
  await expect(preview.getByRole("row", { name: /checkout\.v2/ })).toContainText(/Rule 2 matches \(bucket \d+ of 10,000\)/);

  // Resources: the same declare, PUT, complete flow as ticket attachments; the worker checks the bytes.
  await owner.getByRole("tab", { name: "Resources" }).click();
  await owner.getByLabel("Choose files").setInputFiles({ name: "strings.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ hello: f.stamp })) });
  await owner.getByRole("button", { name: "Upload" }).click();
  await expect(owner.getByRole("table").getByRole("row", { name: /application\/json/ }).first()).toContainText("Ready", { timeout: 60_000 });

  // Revisions: the server checks values too, and a draft hands off to the CLI.
  await owner.getByRole("tab", { name: "Revisions" }).click();
  const draft = owner.getByRole("form", { name: "New revision" });
  await expect(draft.getByText("1 flag from the Flags tab: checkout.v2.")).toBeVisible();
  await draft.getByLabel("maxItems").fill("150");
  await draft.getByRole("button", { name: "Draft revision" }).click();
  await expect(draft.getByText("At most 100.")).toBeVisible();
  await draft.getByLabel("maxItems").fill("50");
  await draft.getByRole("checkbox").first().check();
  await draft.getByLabel("Path in the revision").fill("strings/en.json");
  await draft.getByRole("button", { name: "Draft revision" }).click();
  const done = owner.getByRole("status").filter({ hasText: "drafted" });
  await expect(done).toContainText(/Revision #\d+ drafted\. Waiting for signature\./);
  const number = (await done.innerText()).match(/Revision #(\d+)/)![1];
  await expect(done.getByText(`patchpilot data sign ${number} --key <content key>`)).toBeVisible();
  const row = owner.getByRole("list", { name: "Revisions" }).getByRole("listitem").first();
  await expect(row).toContainText(`Revision #${number}`);
  await expect(row).toContainText("Waiting for signature");

  // What the API stored is what the console showed.
  const stored = await rpcData(owner, "customer.v1.Data/GetRevision", { organizationId: f.gate.id, appId: f.app.id, number: Number(number) });
  expect(stored.config.find((c: { key: string }) => c.key === "maxItems").valueJson).toBe("50");
  expect(JSON.parse(stored.flagsJson)[0].rules[1].split.map((s: { basisPoints: number }) => s.basisPoints)).toEqual([6000, 4000]);
  expect(stored.resources[0].path).toBe("strings/en.json");
});

test("the CLI signs the draft and deploys it, and the console shows a data deployment by revision", async ({ browser }) => {
  const f = fixtures();
  const owner = await as(browser, "owner");
  await owner.goto(urls.customer);
  const { revisions } = await rpcData(owner, "customer.v1.Data/ListRevisions", { organizationId: f.gate.id, appId: f.app.id });
  const draft = revisions.find((r: { status: string }) => r.status === "DATA_REVISION_STATUS_DRAFT");
  const token = await rpcData(owner, "customer.v1.ApiTokens/CreateApiToken", {
    organizationId: f.gate.id,
    name: `Data CLI ${f.stamp}`,
    scopes: ["apps:read", "data:read", "data:write", "deployments:write"],
    lifetimeDays: 1,
  });
  const cli = cliForApp(f.app.id, token.secret);
  expect(cli("data", "sign", String(draft.number), "--key", ".keys/content.pem")).toContain(`Signed revision #${draft.number}`);
  const created = cli("deploy", "create", "--track", "data", "--revision", String(draft.number), "--schema", `${draft.schema.name}@${draft.schema.major}`, "--channel", "staging", "--max-percent", "50");
  const deployment = /Deployment (\S+):/.exec(created)![1]!;
  cli("deploy", "step", deployment, "--percent", "25", "--key", ".keys/deployment.pem");

  await owner.goto(`${urls.customer}/orgs/${f.gate.id}/apps/${f.app.id}/data?tab=revisions`);
  const row = owner.getByRole("list", { name: "Revisions" }).getByRole("listitem").filter({ hasText: `Revision #${draft.number}` });
  await expect(row).toContainText("Signed");
  await expect(row.getByText(`patchpilot deploy create --track data --revision ${draft.number} --schema ${draft.schema.name}@${draft.schema.major}`, { exact: false })).toBeVisible();

  await owner.goto(`${urls.customer}/orgs/${f.gate.id}/apps/${f.app.id}/deployments`);
  const listed = owner.getByRole("row", { name: new RegExp(`Revision #${draft.number}`) });
  await expect(listed).toContainText("Data");
  await expect(listed).toContainText(`${draft.schema.name}@${draft.schema.major}`);
  await expect(listed).toContainText("25% of 50%");
  await expect(owner.getByRole("row", { name: /Update #\d+/ })).toHaveCount(1);

  await listed.getByRole("link", { name: `Revision #${draft.number}` }).click();
  await expect(owner.getByRole("heading", { level: 1 })).toContainText(`staging · Android · Revision #${draft.number}`);
  await expect(owner.locator("#guardrail")).toHaveCount(0);
  await expect(owner.getByText(`${draft.schema.name}@${draft.schema.major}`)).toBeVisible();
});

test("a member without data.write sees data read-only, and the API refuses their writes", async ({ browser }) => {
  const f = fixtures();
  const owner = await as(browser, "owner");
  const member = await as(browser, "member");
  await owner.goto(urls.customer);
  const org = (await rpcData(owner, "customer.v1.Organizations/CreateOrganization", { name: `Data QA ${f.stamp}` })).organization;
  const invite = await rpcData(owner, "customer.v1.Organizations/CreateInvitation", { organizationId: org.id, email: customers.member.email, role: "ROLE_QA" });
  await member.goto(urls.customer);
  await rpcData(member, "customer.v1.Organizations/AcceptInvitation", { token: invite.token });
  const app = (
    await rpcData(owner, "customer.v1.Apps/CreateApp", {
      organizationId: org.id,
      name: `Data app ${f.stamp}`,
      slug: `data-${f.stamp}`,
      platforms: [{ platform: "PLATFORM_ANDROID", storeId: `com.example.data${f.stamp}` }],
    })
  ).app;

  await member.goto(`${urls.customer}/orgs/${org.id}/apps/${app.id}/data`);
  await expect(member.getByText("You can view data but not change it.")).toBeVisible();
  await expect(member.getByText("An owner, admin or developer can create one.")).toBeVisible();
  await expect(member.getByRole("button", { name: "New schema" })).toHaveCount(0);
  await member.getByRole("tab", { name: "Flags" }).click();
  await expect(member.getByRole("button", { name: "Add flag" })).toHaveCount(0);
  await member.getByRole("tab", { name: "Resources" }).click();
  await expect(member.getByLabel("Choose files")).toHaveCount(0);
  await member.getByRole("tab", { name: "Revisions" }).click();
  await expect(member.getByRole("form", { name: "New revision" })).toHaveCount(0);
  await expect(member.getByText("No revisions yet.")).toBeVisible();

  const res = await rpc(member, "customer.v1.Data/CreateSchema", { organizationId: org.id, appId: app.id, schema: { name: "nope", major: 1 }, keysJson: "[]" }, urls.customer);
  expect(res.body.code).toBe("permission_denied");
});
