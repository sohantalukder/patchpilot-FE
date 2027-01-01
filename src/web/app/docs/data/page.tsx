import Link from "next/link";

import { CodeBlock } from "../code-block";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata("/docs/data", "Typed remote config, feature flags and resource files, signed with your own keys and rolled out like an update.");

const keyTypes = [
  { t: "bool", rules: "true or false." },
  { t: "int", rules: "A 64-bit integer. Optional min, max and enum." },
  { t: "double", rules: "A finite number. Optional min and max." },
  { t: "string", rules: "Up to 4,096 bytes of UTF-8. Optional maxLength (in bytes) and enum." },
  { t: "json", rules: "Any JSON value up to 64 KiB, nested at most 32 deep." },
];

const conditions = [
  { field: "platform", ops: "eq, in", values: "android, ios" },
  { field: "channel", ops: "eq, in", values: "A channel name" },
  { field: "appVersion", ops: "gte, lt", values: "MAJOR[.MINOR[.PATCH]], for example 2.5 or 2.5.1" },
  { field: "attribute", ops: "eq, in", values: "Any string up to 256 bytes; the condition also names the attribute" },
];

const limits = [
  { what: "Config keys per schema and revision", max: "500" },
  { what: "Flags per revision", max: "200" },
  { what: "Variants per flag", max: "20" },
  { what: "Rules per flag", max: "20" },
  { what: "Conditions per rule", max: "10" },
  { what: "Resources per revision", max: "200" },
  { what: "string value", max: "4,096 bytes" },
  { what: "json value", max: "64 KiB, nested 32 deep" },
  { what: "One resource", max: "10 MiB" },
  { what: "All resources of a revision", max: "50 MiB" },
  { what: "A screen", max: "256 KiB, 2,000 components, 24 deep, 200 children each" },
  { what: "Signed data envelope", max: "1 MiB" },
];

const schema = `{
  "name": "main",
  "major": 2,
  "keys": [
    { "key": "home.title", "type": "string", "default": "Welcome", "maxLength": 80 },
    { "key": "maxItems", "type": "int", "default": 20, "min": 1, "max": 100 },
    { "key": "checkout.enabled", "type": "bool", "default": false, "description": "Kill switch for checkout" }
  ]
}`;

const workflow = `patchpilot data schema create --file schema.json
patchpilot data pull --schema main@2 --platform android   # writes data.json
# edit the values and flags in data.json
patchpilot data push                                     # drafts Revision #4
patchpilot data sign 4 --key keys/content.pem`;

const flag = `{
  "key": "checkout.v2",
  "variants": { "old": { "type": "bool", "value": false }, "new": { "type": "bool", "value": true } },
  "default": "old",
  "seed": "checkout-v2-2026-12",
  "rules": [
    { "conditions": [{ "field": "attribute", "name": "tier", "op": "in", "values": ["gold", "staff"] }], "variant": "new" },
    {
      "conditions": [{ "field": "appVersion", "op": "gte", "value": "2.5" }],
      "split": [{ "variant": "new", "basisPoints": 2500 }, { "variant": "old", "basisPoints": 7500 }]
    }
  ]
}`;

const screen = `{
  "ui": 1,
  "screen": "promo",
  "catalog": 1,
  "root": { "type": "column", "props": { "gap": 12, "padding": 16 }, "children": [
    { "type": "text", "props": { "value": { "$config": "home.title" }, "style": "headline" } },
    { "type": "image", "props": { "src": "img/promo.png", "alt": "The sale banner", "width": 2, "height": 1 } },
    { "type": "button", "props": { "label": "Shop the sale" }, "action": { "navigate": "/sale" } }
  ] }
}`;

const renderScreen = `// Kotlin with patchpilot-ui (Compose)
PatchPilotScreen(data.screen("promo"), onAction = { router.handle(it) }) { BuiltInPromo() }

// Swift with PatchPilotUI (SwiftUI)
PatchPilotScreen(data.screen("promo"), onAction: { router.handle($0) }) { BuiltInPromo() }

// Flutter with patchpilot_data
PatchPilotScreen(screen: await data.screen('promo'), onAction: router.handle, fallback: const BuiltInPromo())`;

const deploy = `patchpilot deploy create --track data --revision 4 --schema main@2 --channel production --max-percent 25
patchpilot deploy step <deployment id> --percent 5 --key keys/deployment.pem
# later, to go wider
patchpilot deploy step <deployment id> --percent 25 --key keys/deployment.pem`;

export default function DataPage() {
  return (
    <DocPage href="/docs/data">
      <DocSection id="overview" title="How it works">
        <p>
          Data is typed config values, feature flags and non-executable files that an app reads at run time. It works with the{" "}
          <Link href="/docs/sdk/kotlin">Kotlin</Link>, <Link href="/docs/sdk/swift">Swift</Link>,{" "}
          <Link href="/docs/sdk/kmp">Kotlin Multiplatform</Link> and <Link href="/docs/sdk/flutter">Flutter</Link> SDKs, and in React Native apps
          with the <Link href="/docs/sdk/react-native-data">React Native data SDK</Link>. It follows the same
          rules as an update: you sign every revision with your content key and every rollout step with your deployment key, and the SDK
          checks both against your app&apos;s root before it uses a single value.
        </p>
        <ol>
          <li>Create a schema: the keys an app build understands, with a type and a default for each.</li>
          <li>Draft a revision with values for those keys, flags and resource files.</li>
          <li>Sign the revision with your content key, on your machine.</li>
          <li>Deploy it to a channel and widen it with signed steps, as you would an update.</li>
        </ol>
        <CodeBlock code={workflow} />
      </DocSection>

      <DocSection id="schemas" title="Schemas">
        <p>
          A schema has a name and a major version, written <code>name@major</code>, for example <code>main@2</code>. The name is lowercase
          letters, digits and dashes. Each store build embeds the schema it understands, and only revisions of exactly that name and major
          reach it. A schema never changes after you create it: to add, remove or change a key, create the next major.
        </p>
        <p>Each key has a type, a default and an optional description:</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Type</th>
                <th scope="col">Values and checks</th>
              </tr>
            </thead>
            <tbody>
              {keyTypes.map((k) => (
                <tr key={k.t}>
                  <td>
                    <code>{k.t}</code>
                  </td>
                  <td>{k.rules}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <CodeBlock code={schema} label="schema.json" />
      </DocSection>

      <DocSection id="revisions" title="Revisions">
        <p>
          A revision is one set of values, flags and resources for one schema and one platform. People see it as &quot;Revision #N&quot;,
          numbered per app. <code>patchpilot data pull</code> writes the latest revision (or the schema&apos;s defaults) to{" "}
          <code>data.json</code>, and <code>patchpilot data push</code> drafts a new revision from it. PatchPilot checks every value against
          its key (type, range, enum, length), fills missing keys with their defaults and refuses unknown keys.
        </p>
        <p>
          A draft does nothing until you sign it with <code>patchpilot data sign &lt;n&gt; --key &lt;content key&gt;</code>. The CLI first
          compares the draft with your <code>data.json</code> and refuses to sign if a value, flag or resource path differs. A signed
          revision never changes; to change a value, draft the next revision.
        </p>
      </DocSection>

      <DocSection id="flags" title="Feature flags">
        <p>
          A flag has up to 20 named variants, all of one type, a default variant and up to 20 rules. The SDK walks the rules in order, and the
          first rule whose conditions all match decides. A rule either serves one variant or splits devices between variants by percentage,
          adding up to 100%. When no rule matches, the device gets the default.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Condition</th>
                <th scope="col">Operators</th>
                <th scope="col">Values</th>
              </tr>
            </thead>
            <tbody>
              {conditions.map((c) => (
                <tr key={c.field}>
                  <td>
                    <code>{c.field}</code>
                  </td>
                  <td>{c.ops}</td>
                  <td>{c.values}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Flags are evaluated on the device. Attributes, such as a user&apos;s tier, are passed by your code to the SDK and never leave the
          device. A missing attribute never matches, and an app version in any other format (a prerelease tag, a fourth part) never matches an{" "}
          <code>appVersion</code> condition. A split puts each installation in a bucket computed with SHA-256 from the app, the flag, its
          seed and the installation ID, so the same installation stays in the same variant until the seed or the split changes.
        </p>
        <CodeBlock code={flag} label="a flag in data.json" />
      </DocSection>

      <DocSection id="resources" title="Resource files">
        <p>
          A revision can carry files: JSON, plain text, PNG, JPEG, WebP or SVG. Each file is at most 10 MiB, and all files of a revision
          together at most 50 MiB. Paths ending in an executable extension (<code>.js</code>, <code>.so</code>, <code>.dex</code>,{" "}
          <code>.wasm</code>, <code>.jar</code> and others) are refused whatever the type.
        </p>
        <CodeBlock code="patchpilot data resource add img/logo.png" />
        <p>
          After the upload, a worker checks the file&apos;s size and SHA-256 and that the bytes are what the type says: an image signature,
          JSON that parses, UTF-8 text, or an SVG with no <code>script</code> or <code>foreignObject</code> element. A resource is{" "}
          <em>awaiting upload</em>, <em>verifying</em>, then <em>verified</em> or <em>rejected</em>; an upload that never finishes{" "}
          <em>expires</em>. Only verified files can go into a revision. The SDKs hand SVG files to the app as files; never load one into a
          web view.
        </p>
      </DocSection>

      <DocSection id="screens" title="Signed UI screens">
        <p>
          A resource at <code>ui/&lt;id&gt;.json</code> is a screen: a tree of components from a fixed catalog (text, image, button,
          column, row, stack, card, list, spacer, divider, and custom components your app registers by name). Text can come from a{" "}
          <code>string</code> config value of the same revision, and images are resources of the revision. A screen can&apos;t set
          colours or fonts; it uses your app&apos;s theme. Nothing in it runs: a tap hands the app a route to open, a URL from config, or the
          name of a handler it registered, and the app decides what to do.
        </p>
        <CodeBlock code={screen} label="ui/promo.json" />
        <p>
          <code>patchpilot ui validate</code> checks a screen on your machine, and <code>patchpilot data resource add</code> refuses a
          file in a <code>ui/</code> folder that isn&apos;t one. When a revision is drafted, PatchPilot checks each screen again against
          that revision&apos;s config and files, the same way devices do, and refuses the draft if a device would refuse the screen. The
          console shows each screen of a revision on the Revisions tab.
        </p>
        <CodeBlock code={renderScreen} label="drawing a screen" />
        <p>
          The Kotlin and Swift SDKs verify the revision, check the screen and resolve its text, URLs and images. Kotlin and Kotlin
          Multiplatform apps draw it with <code>patchpilot-ui</code> (Compose), Swift apps with <code>PatchPilotUI</code> (SwiftUI), and
          Flutter apps with the widget in <code>patchpilot_data</code>. Every screen needs a built-in one: when there is no screen, it fails
          a check, or it names a custom component the app didn&apos;t register, the app shows its own. React Native apps don&apos;t draw
          screens yet.
        </p>
      </DocSection>

      <DocSection id="signing" title="Signing">
        <p>
          Data uses the keys you already have for updates. A revision needs your content key, and each rollout step needs your deployment
          key, with the channel allowed by your root. The CLI signs on your machine and sends only the signature. PatchPilot never holds a
          private key, so it can&apos;t change a value, a flag or a file that devices accept. See{" "}
          <Link href="/docs/signing">Signing and keys</Link>.
        </p>
      </DocSection>

      <DocSection id="deploying" title="Deploying">
        <p>
          A data deployment is a deployment like any other. Pass <code>--track data</code> and the revision number. With{" "}
          <code>--schema</code>, the CLI also checks that the revision is for the schema you expect.
        </p>
        <CodeBlock code={deploy} />
        <p>
          Protected channels wait for another member&apos;s approval in the console. Then each step is signed with{" "}
          <code>patchpilot deploy step &lt;deployment id&gt; --percent &lt;p&gt; --key &lt;deployment key&gt;</code>, or prepared without{" "}
          <code>--key</code> and signed later with <code>patchpilot deploy sign &lt;deployment id&gt; --key &lt;deployment key&gt;</code>.
          Pause, resume and withdraw work as for updates; after a withdrawal, devices go back to the defaults built into the app. A data
          deployment has its own rollout counter, so it never blocks or replays an update&apos;s deployment. In the console&apos;s
          Deployments list it is labelled Data and shows &quot;Revision #N&quot;. See <Link href="/docs/rollouts">Rollouts and health</Link>.
        </p>
      </DocSection>

      <DocSection id="console" title="In the console">
        <p>
          Each app has a Data page with four tabs: Config, Flags, Resources and Revisions. Owners, admins and developers can edit there;
          other members see it read-only. Signing still happens in the CLI. An open revision on the Revisions tab shows a preview of each
          of its screens, what each tap does, or why devices would refuse it. Images show as labelled frames.
        </p>
      </DocSection>

      <DocSection id="limits" title="Limits">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">What</th>
                <th scope="col">At most</th>
              </tr>
            </thead>
            <tbody>
              {limits.map((l) => (
                <tr key={l.what}>
                  <td>{l.what}</td>
                  <td>{l.max}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="not-supported" title="What isn't supported">
        <ul>
          <li>
            Data is signed, not secret. Anyone who knows your organization and app IDs can read it, so never put secrets in config.
          </li>
          <li>Adding a key needs a new schema major, and builds embedded with the old major stop getting new data.</li>
          <li>Resources can&apos;t be removed.</li>
          <li>Schemas and revisions aren&apos;t in the organization export. Data deployments are.</li>
          <li>
            Guardrails work for code updates only. The data SDKs send nothing unless the app calls <code>reportSession()</code>, which sends one
            session event per launch for Insights.
          </li>
          <li>Data isn&apos;t billed and doesn&apos;t count toward activations.</li>
        </ul>
      </DocSection>
    </DocPage>
  );
}
