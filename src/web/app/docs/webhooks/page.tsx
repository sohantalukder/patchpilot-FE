import type { Metadata } from "next";
import Link from "next/link";

import { CodeBlock } from "../code-block";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { Note } from "../note";

export const metadata: Metadata = {
  title: "Webhooks · PatchPilot docs",
  description: "Get signed HTTPS alerts when deployments change state, a guardrail pauses a rollout or your activations near the plan's limit, and verify them.",
};

const events = [
  { type: "deployment.approved", when: "A member approved a deployment, or turning a channel's approval off released one that was waiting." },
  { type: "deployment.published", when: "A signed rollout step was published: the deployment started or widened." },
  { type: "deployment.paused", when: "A member paused a deployment." },
  { type: "deployment.resumed", when: "A member resumed a paused deployment." },
  { type: "deployment.withdrawn", when: "A signed withdrawal step was published." },
  { type: "deployment.held", when: "PatchPilot security or operations staff held the deployment paused during an incident." },
  { type: "deployment.released", when: "PatchPilot released that hold." },
  { type: "guardrail.paused", when: "A guardrail paused the deployment because its rollback rate went over your limit." },
  { type: "quota.threshold", when: "This month's healthy activations reached 80% or 100% of your plan. Each threshold is sent once a month." },
];

const body = `{
  "id": "01a2ae67-7c1e-7d40-9a51-2f8e3c0b6a11",
  "type": "deployment.paused",
  "createdAt": "2026-12-25T10:01:00Z",
  "organizationId": "01a2ae60-1b2c-7d3e-8f40-5a6b7c8d9e0f",
  "data": {
    "deployment": { "id": "…", "state": "paused", "platform": "android", "channel": "production", "maxBasisPoints": 1000, "guardrail": null },
    "app": { "id": "…", "name": "Shop", "slug": "shop" },
    "update": { "id": "…", "number": 14 },
    "actor": "identity"
  }
}`;

const verify = `import crypto from "node:crypto";
import express from "express";

const secret = process.env.PATCHPILOT_WEBHOOK_SECRET; // ppwh_…
const seen = new Set(); // use your database in production

const app = express();
// Verify the exact bytes PatchPilot sent, before any JSON parsing.
app.post("/patchpilot", express.raw({ type: "application/json", limit: "1mb" }), (req, res) => {
  const header = req.get("PatchPilot-Signature") ?? "";
  const parts = header.split(",").map((p) => p.trim().split("="));
  const t = parts.find(([k]) => k === "t")?.[1];
  const sigs = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 300) return res.sendStatus(400);

  const expected = crypto.createHmac("sha256", secret).update(\`\${t}.\`).update(req.body).digest();
  const ok = sigs.some((s) => {
    const got = Buffer.from(s, "hex");
    return got.length === expected.length && crypto.timingSafeEqual(got, expected);
  });
  if (!ok) return res.sendStatus(400);

  const event = JSON.parse(req.body.toString("utf8"));
  if (seen.has(event.id)) return res.sendStatus(200); // a retry or a redelivery
  seen.add(event.id);
  // Hand the event to a queue and answer quickly; PatchPilot waits 10 seconds at most.
  res.sendStatus(200);
});

app.listen(8080);`;

export default function Page() {
  return (
    <DocPage href="/docs/webhooks">
      <DocSection id="overview" title="What you get">
        <p>
          PatchPilot can post a JSON request to an HTTPS endpoint you run whenever something in this list happens. Owners and admins add
          endpoints in the console under <strong>Settings → Webhooks</strong>, choose the events for each, and see every delivery there. An
          organization can have up to 10 endpoints.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Event</th>
                <th scope="col">Sent when</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.type}>
                  <td>
                    <code>{e.type}</code>
                  </td>
                  <td>{e.when}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <strong>Send test event</strong> in the console sends <code>webhook.test</code> to one endpoint. Guardrails and holds are
          explained in <Link href="/docs/rollouts">Rollouts and health</Link>, activations in <Link href="/docs/billing">Plans and billing</Link>.
        </p>
      </DocSection>

      <DocSection id="endpoint" title="Endpoint rules">
        <ul>
          <li>
            The URL must use <code>https://</code> on port 443, with a valid certificate. No user name or password in the URL.
          </li>
          <li>
            The host must be reachable from the internet. Private, loopback, link-local and other reserved addresses are refused when you add
            the endpoint and checked again on every request, after the name is resolved.
          </li>
          <li>PatchPilot doesn&apos;t follow redirects. A 3xx answer counts as a failed attempt.</li>
          <li>
            Slack incoming-webhook URLs are accepted, but Slack receives PatchPilot&apos;s JSON rather than a formatted message. Point the
            endpoint at a small relay if you want Slack messages.
          </li>
        </ul>
      </DocSection>

      <DocSection id="payload" title="The request">
        <p>
          Every request is a <code>POST</code> with <code>Content-Type: application/json</code> and these headers:
        </p>
        <ul>
          <li>
            <code>PatchPilot-Signature</code>: <code>t=&lt;unix seconds&gt;,v1=&lt;hex HMAC-SHA256&gt;</code>
          </li>
          <li>
            <code>PatchPilot-Event-Id</code> and <code>PatchPilot-Event-Type</code>, the same as <code>id</code> and <code>type</code> in the
            body
          </li>
          <li>
            <code>PatchPilot-Delivery-Attempt</code>, from 1 to 8
          </li>
        </ul>
        <CodeBlock code={body} label="json" />
        <p>
          A <code>quota.threshold</code> event carries <code>month</code>, <code>percent</code>, <code>used</code>, <code>limit</code> and{" "}
          <code>plan</code> in <code>data</code>. Payloads never contain member names, emails, signed documents or your keys.
        </p>
      </DocSection>

      <DocSection id="verify" title="Verifying the signature">
        <p>
          The signing secret is shown once when you add the endpoint or rotate its secret. It starts with <code>ppwh_</code>. To check a
          request:
        </p>
        <ol>
          <li>
            Read <code>t</code> and every <code>v1</code> from the <code>PatchPilot-Signature</code> header.
          </li>
          <li>
            Refuse the request if <code>t</code> is more than 5 minutes from your clock. A captured request can&apos;t be replayed later.
          </li>
          <li>
            Compute HMAC-SHA256 over <code>t</code>, a period, and the raw request body, keyed with the whole secret string, including{" "}
            <code>ppwh_</code>.
          </li>
          <li>Compare it with each <code>v1</code> in constant time. Accept if one matches.</li>
        </ol>
        <CodeBlock code={verify} label="server.mjs" />
        <p>
          To test your code: with the secret <code>ppwh_example-secret-do-not-use</code>, the body <code>{`{"id":"evt"}`}</code> and{" "}
          <code>t=1767225600</code>, the signature is{" "}
          <code className="break-all">a152e94b45357d6429f979f46b452a170100fff4611b1de5bf234ceb5e510436</code>.
        </p>
        <Note title="Parse after verifying">
          Frameworks that parse JSON before your handler runs change the bytes. Verify the raw body, then parse it.
        </Note>
      </DocSection>

      <DocSection id="retries" title="Retries and duplicates">
        <p>
          Any 2xx answer within 10 seconds counts as delivered. Anything else is tried again after 1 minute, 5 minutes, 30 minutes, 1 hour,
          3 hours, 6 hours and 12 hours, so 8 attempts over about 22 hours, and then the delivery is marked failed. PatchPilot keeps the
          status code, how long it took, the error and the first 256 bytes of your answer for each delivery, for 45 days.
        </p>
        <p>
          Delivery is at least once, and events of one endpoint can arrive out of order. Use <code>id</code> to drop duplicates and{" "}
          <code>createdAt</code> to order them. <strong>Redeliver</strong> in the console sends the same event, with the same{" "}
          <code>id</code>, again.
        </p>
      </DocSection>

      <DocSection id="rotation" title="Rotating the secret">
        <p>
          <strong>Rotate secret</strong> replaces it at once: the next request is signed with the new secret only. There is no overlap, so
          put the new secret in your receiver right away; requests it refuses in between are retried on the schedule above. Rotate at once if
          the secret may have leaked, and search logs and repositories for <code>ppwh_</code>.
        </p>
      </DocSection>
    </DocPage>
  );
}
