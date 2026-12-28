import Link from "next/link";

import { CodeBlock } from "../code-block";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { Note } from "../note";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata(
  "/docs/api",
  "The PatchPilot customer REST API for the CLI and CI, API token scopes, rate limits, errors, and the device delivery protocol for update, data and store checks and events.",
);

const scopes = [
  { scope: "org:read", gives: "Read the token's organization." },
  { scope: "apps:read", gives: "Read apps, runtimes and store releases, and the artifacts, roots, updates and deployments under them." },
  { scope: "releases:write", gives: "Register store builds and their runtimes." },
  { scope: "artifacts:write", gives: "Upload update files." },
  { scope: "roots:write", gives: "Upload signed trust roots." },
  { scope: "updates:write", gives: "Draft updates and submit their signatures." },
  { scope: "deployments:write", gives: "Create deployments, prepare and publish signed steps, pause and resume." },
  { scope: "data:read", gives: "Read data schemas, revisions and resources." },
  { scope: "data:write", gives: "Create schemas, draft and sign revisions, upload resources." },
  { scope: "store:read", gives: "Read store releases and production approval requests." },
  { scope: "store:write", gives: "Report store results, ask for production approvals and use them." },
];

const app = "/v1/apps/{appId}";

const endpoints = [
  { method: "GET", path: "/v1/token", scope: "any", does: "Describe the presented token: its organization and scopes." },
  { method: "GET", path: "/v1/organizations/{orgId}", scope: "org:read", does: "Get the token's organization." },
  { method: "GET", path: "/v1/apps", scope: "apps:read", does: "List the organization's apps." },
  { method: "GET", path: app, scope: "apps:read", does: "Get one app with its platforms and channels." },
  { method: "GET", path: `${app}/runtimes`, scope: "apps:read", does: "List the app's registered runtimes." },
  { method: "POST", path: `${app}/runtimes`, scope: "releases:write", does: "Register a native runtime before its store build exists." },
  { method: "GET", path: `${app}/releases`, scope: "apps:read", does: "List the app's store releases." },
  { method: "POST", path: `${app}/releases`, scope: "releases:write", does: "Register a store build and its runtime." },
  { method: "POST", path: `${app}/artifacts`, scope: "artifacts:write", does: "Start uploading one update file." },
  { method: "GET", path: `${app}/artifacts/{artifactId}`, scope: "apps:read", does: "Get an artifact's status." },
  { method: "POST", path: `${app}/artifacts/{artifactId}/complete`, scope: "artifacts:write", does: "Hand an uploaded file to verification." },
  { method: "POST", path: `${app}/roots`, scope: "roots:write", does: "Upload the app's next trust root." },
  { method: "GET", path: `${app}/roots/latest`, scope: "apps:read", does: "Get the app's newest trust root." },
  { method: "POST", path: `${app}/updates/validate`, scope: "updates:write", does: "Check an update without storing it." },
  { method: "GET", path: `${app}/updates`, scope: "apps:read", does: "List the app's updates." },
  { method: "POST", path: `${app}/updates`, scope: "updates:write", does: "Draft an update." },
  { method: "GET", path: `${app}/updates/{updateId}`, scope: "apps:read", does: "Get an update with its files." },
  { method: "POST", path: `${app}/updates/{updateId}/signature`, scope: "updates:write", does: "Submit the signature of a draft." },
  { method: "GET", path: `${app}/deployments`, scope: "apps:read", does: "List the app's deployments." },
  { method: "POST", path: `${app}/deployments`, scope: "deployments:write", does: "Request a deployment of a signed update." },
  { method: "GET", path: `${app}/deployments/{deploymentId}`, scope: "apps:read", does: "Get a deployment with its steps." },
  { method: "POST", path: `${app}/deployments/{deploymentId}/steps`, scope: "deployments:write", does: "Prepare the next signed step." },
  {
    method: "POST",
    path: `${app}/deployments/{deploymentId}/steps/{stepId}/signature`,
    scope: "deployments:write",
    does: "Publish a step with its signature.",
  },
  { method: "POST", path: `${app}/deployments/{deploymentId}/pause`, scope: "deployments:write", does: "Pause a deployment." },
  { method: "POST", path: `${app}/deployments/{deploymentId}/resume`, scope: "deployments:write", does: "Resume a deployment." },
  { method: "GET", path: `${app}/data/schemas`, scope: "data:read", does: "List the app's data schemas." },
  { method: "POST", path: `${app}/data/schemas`, scope: "data:write", does: "Create a data schema major." },
  { method: "GET", path: `${app}/data/schemas/{schemaName}/{major}`, scope: "data:read", does: "Get one data schema major." },
  { method: "GET", path: `${app}/data/revisions`, scope: "data:read", does: "List the app's data revisions." },
  { method: "POST", path: `${app}/data/revisions`, scope: "data:write", does: "Draft a data revision." },
  { method: "GET", path: `${app}/data/revisions/{number}`, scope: "data:read", does: "Get a data revision with its payload." },
  { method: "POST", path: `${app}/data/revisions/{number}/signature`, scope: "data:write", does: "Submit the signature of a data revision." },
  { method: "GET", path: `${app}/data/resources`, scope: "data:read", does: "List the app's data resources." },
  { method: "POST", path: `${app}/data/resources`, scope: "data:write", does: "Start uploading one data resource." },
  { method: "POST", path: `${app}/data/resources/{artifactId}/complete`, scope: "data:write", does: "Hand an uploaded data resource to verification." },
  { method: "GET", path: `${app}/store/releases`, scope: "store:read", does: "List the app's store releases per build and track." },
  { method: "POST", path: `${app}/store/releases`, scope: "store:write", does: "Report a store change the CLI made." },
  { method: "POST", path: `${app}/store/actions/check`, scope: "store:write", does: "Ask before a store change." },
  { method: "GET", path: `${app}/store/actions/{actionId}`, scope: "store:read", does: "Get a store action request." },
  { method: "POST", path: `${app}/store/actions/{actionId}/claim`, scope: "store:write", does: "Use an approved request, once." },
  { method: "POST", path: `${app}/store/actions/{actionId}/finish`, scope: "store:write", does: "Report how a claimed request went." },
];

const deliveryEndpoints = [
  {
    path: "/v1/check",
    host: "updates",
    asks: "Is there an update for this installation?",
    fields: "protocol, organizationId, appId, platform, runtimeId, channel, installationId, generation, rootVersion",
  },
  {
    path: "/v1/data/check",
    host: "updates",
    asks: "Is there a data revision for this schema major?",
    fields: "protocol, organizationId, appId, platform, channel, schema (name and major), installationId, generation, rootVersion",
  },
  {
    path: "/v1/store/check",
    host: "updates",
    asks: "Is a newer store build live for production users?",
    fields: "protocol, organizationId, appId, platform, installedVersion",
  },
  {
    path: "/v1/events",
    host: "events",
    asks: "Store this batch of device events.",
    fields: "protocol, organizationId, appId, platform, runtimeId, channel, installationId, events, and optionally osVersion and sdkVersion",
  },
];

const deliveryStatuses = [
  { code: "200", means: "The answer. /v1/check returns no_update, update_available or withdrawn; /v1/data/check returns no_update, data_available or withdrawn; /v1/store/check returns update_available, up_to_date or unknown. Never cached." },
  { code: "202", means: "/v1/events only: the batch is stored, and accepted counts the events that were new. The device can drop the batch." },
  { code: "400", means: "The request is malformed or uses an unsupported protocol version. For events, sending the batch again won't help." },
  { code: "413", means: "/v1/events only: the body is over 64 KiB." },
  { code: "429", means: "Too many requests. Retry after the Retry-After header; for events, keep the batch." },
  { code: "503", means: "A dependency is down. A check answers temporarily_unavailable (or unknown for the store check); keep running what you run and retry later." },
];

const limits = [
  { surface: "Customer API with an API token", per: "Client address", limit: "120 requests a minute" },
  { surface: "Update, data and store checks", per: "Client address", limit: "600 requests a minute" },
  { surface: "Update and data checks", per: "Installation", limit: "30 requests a minute" },
  { surface: "Events", per: "Client address", limit: "600 requests a minute" },
  { surface: "Events", per: "Installation", limit: "10 requests a minute" },
];

const tokenCheck = `curl https://api.example.com/v1/token \\
  -H "Authorization: Bearer $PATCHPILOT_TOKEN"`;

const problem = `HTTP/1.1 403 Forbidden
Content-Type: application/problem+json

{
  "type": "...",
  "title": "...",
  "status": 403,
  "code": "...",
  "detail": "...",
  "requestId": "0f3c..."
}`;

export default function ApiPage() {
  return (
    <DocPage href="/docs/api">
      <DocSection id="overview" title="Two APIs">
        <p>PatchPilot has two public HTTP APIs, each on its own host under your PatchPilot domain:</p>
        <ul>
          <li>
            The customer API at <code>api.&lt;domain&gt;</code>, for the CLI and CI. It manages apps, releases, updates, deployments, data
            and store releases, and needs an API token.
          </li>
          <li>
            The delivery API at <code>updates.&lt;domain&gt;</code> and <code>events.&lt;domain&gt;</code>, which apps call. It answers
            update, data and store checks and takes device events. It needs no credentials.
          </li>
        </ul>
        <p>
          Both are versioned under <code>/v1</code>. The examples use <code>api.example.com</code> and{" "}
          <code>updates.example.com</code> as placeholders for your account&apos;s addresses.
        </p>
      </DocSection>

      <DocSection id="authentication" title="Authentication">
        <p>
          The customer API takes an organization API token as a bearer token. An owner or admin creates it in the console under the
          organization&apos;s API tokens. The console shows the token once and offers a lifetime of 7, 30, 90, 180 or 365 days. Tokens
          start with <code>ppat_</code> so secret scanners can find leaked ones. PatchPilot stores only a hash, and you can revoke a
          token at any time.
        </p>
        <CodeBlock code={tokenCheck} />
        <p>
          A token acts for one organization and only within its scopes. Another organization&apos;s resources answer 404, the same as
          ones that do not exist. A missing, malformed, unknown, expired or revoked token answers 401, and the cases are not told apart.
          Tokens cannot approve deployments or touch billing.
        </p>
      </DocSection>

      <DocSection id="scopes" title="Scopes">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Scope</th>
                <th scope="col">Allows</th>
              </tr>
            </thead>
            <tbody>
              {scopes.map((s) => (
                <tr key={s.scope}>
                  <td>
                    <code>{s.scope}</code>
                  </td>
                  <td>{s.gives}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          A token without the scope an operation needs gets 403. Give each token the fewest scopes it needs; <Link href="/docs/ci">GitHub
          Actions</Link> shows a split for CI.
        </p>
      </DocSection>

      <DocSection id="endpoints" title="Customer API endpoints">
        <p>
          Every operation below takes an API token. Signing happens in the CLI with your own keys; the API only ever receives public keys
          and signatures.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Method</th>
                <th scope="col">Path</th>
                <th scope="col">Scope</th>
                <th scope="col">What it does</th>
              </tr>
            </thead>
            <tbody>
              {endpoints.map((e) => (
                <tr key={`${e.method} ${e.path}`}>
                  <td>{e.method}</td>
                  <td>
                    <code>{e.path}</code>
                  </td>
                  <td>{e.scope === "any" ? "Any" : <code>{e.scope}</code>}</td>
                  <td>{e.does}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Most lists come newest first and return at most 200 items. A successful JSON answer has the shape{" "}
          <code>{"{ data, meta: { requestId } }"}</code>. There is no REST endpoint to approve or reject a deployment; a member does that
          in the console.
        </p>
      </DocSection>

      <DocSection id="errors" title="Errors">
        <p>
          Errors are RFC 9457 problem details with the media type <code>application/problem+json</code>. Each has a <code>type</code>,{" "}
          <code>title</code>, <code>status</code> and a machine-readable <code>code</code>, and may add a <code>detail</code> and a{" "}
          <code>requestId</code>. Quote the request ID when you ask for support. A problem never contains internal error text.
        </p>
        <CodeBlock code={problem} label="http" />
        <p>
          When the rate limiter itself is unavailable, the API refuses the request with 503 rather than letting it through. Retry later.
        </p>
      </DocSection>

      <DocSection id="rate-limits" title="Rate limits">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Requests</th>
                <th scope="col">Counted per</th>
                <th scope="col">Limit</th>
              </tr>
            </thead>
            <tbody>
              {limits.map((l) => (
                <tr key={`${l.surface} ${l.per}`}>
                  <td>{l.surface}</td>
                  <td>{l.per}</td>
                  <td>{l.limit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          API token requests are counted by client address before the token is checked. Over a limit, you get 429 with a{" "}
          <code>Retry-After</code> header giving the seconds to wait.
        </p>
      </DocSection>

      <DocSection id="openapi" title="OpenAPI document">
        <p>
          Each API serves its own contract. The customer API&apos;s OpenAPI 3.1 document is at{" "}
          <code>https://api.&lt;domain&gt;/openapi.yaml</code>, with a rendered reference at <code>/docs</code> on the same host. The
          delivery API serves the same two paths on <code>updates.&lt;domain&gt;</code>. Both documents are drafts at version{" "}
          <code>1.0.0-draft</code>.
        </p>
      </DocSection>

      <DocSection id="delivery" title="Device delivery protocol">
        <p>
          The SDKs speak this protocol for you. You need it only to debug a device or write your own client. Every request is a{" "}
          <code>POST</code> with a JSON body, and <code>protocol</code> is always <code>1</code>.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Endpoint</th>
                <th scope="col">Host</th>
                <th scope="col">Asks</th>
                <th scope="col">Request fields</th>
              </tr>
            </thead>
            <tbody>
              {deliveryEndpoints.map((d) => (
                <tr key={d.path}>
                  <td>
                    <code>POST {d.path}</code>
                  </td>
                  <td>
                    <code>{d.host}.&lt;domain&gt;</code>
                  </td>
                  <td>{d.asks}</td>
                  <td>{d.fields}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <code>installationId</code> is random, scoped to the app and stable for the installation. It is not an account or device
          identifier. <code>generation</code> is the highest deployment generation the installation has accepted, and{" "}
          <code>rootVersion</code> the newest trust root it trusts.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Status</th>
                <th scope="col">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {deliveryStatuses.map((s) => (
                <tr key={s.code}>
                  <td>{s.code}</td>
                  <td>{s.means}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="signed-answers" title="Signed answers">
        <p>
          Only the signed documents in an answer carry authority. An <code>update_available</code> answer carries the signed deployment
          step, the signed content manifest, any trust roots newer than the device&apos;s, and a download link per file with its SHA-256
          and size. Download links work for 15 minutes and prove nothing about content.
        </p>
        <p>
          The device verifies every document against the root embedded in its store build and checks each file&apos;s size and hash before
          it uses anything. Any other answer, error or timeout means: keep running what you run. How the keys and documents chain is on{" "}
          <Link href="/docs/signing">Signing and keys</Link>.
        </p>
        <p>
          The store check is advice for an &quot;update available&quot; prompt, never a signed instruction, and its answer never names a
          store URL.
        </p>
      </DocSection>

      <DocSection id="events" title="Events">
        <p>
          A batch holds at most 100 events and 64 KiB. Each event has a random UUID <code>id</code>, a <code>type</code>, a{" "}
          <code>time</code> in Unix seconds and, except on <code>session_start</code>, the <code>updateId</code> it is about. The types
          are <code>session_start</code>, <code>update_downloaded</code>, <code>update_download_failed</code>,{" "}
          <code>update_started</code>, <code>update_healthy</code> and <code>update_rolled_back</code>.
        </p>
        <p>
          The server drops duplicates by ID, so a device can resend a whole batch safely. Events older than 7 days, or naming anything
          but one of the app&apos;s signed updates, are dropped. Device times ahead of the server&apos;s are set to the server&apos;s. The
          client address is not stored.
        </p>
      </DocSection>

      <DocSection id="protocol-spec" title="Protocol specification">
        <p>
          The full update protocol, with the document formats, verification order and test vectors, is{" "}
          <code>docs/spec/update-protocol-v1.md</code> in the PatchPilot backend repository. It is not on this site.
        </p>
      </DocSection>

      <DocSection id="dashboard-rpc" title="The dashboard API">
        <Note tone="caution" title="Not a public contract">
          The customer console talks to PatchPilot over a separate Connect RPC API. It is first-party only: it can change with any console
          release and has no compatibility promise. Build your tools on the REST API above.
        </Note>
      </DocSection>
    </DocPage>
  );
}
