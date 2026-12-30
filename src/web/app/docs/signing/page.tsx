import Link from "next/link";


import { TwoKeyDiagram } from "../../two-key-diagram";
import { KeyChainDiagram } from "../../visuals/key-chain-diagram";
import { AtAGlance } from "../at-a-glance";
import { CodeBlock } from "../code-block";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { Note } from "../note";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata("/docs/signing", "PatchPilot's content and deployment keys, the trust root, key rotation, and what the server can and cannot do.");

const keys = [
  { role: "root", signs: "New root versions: the list of keys and what each may sign.", keep: "Offline. In production, two root keys with a threshold of two, stored apart." },
  { role: "content", signs: "Update manifests: every file of an update, by path, size and SHA-256.", keep: "In your CI's secret store or a KMS. One per pipeline is fine." },
  { role: "deployment", signs: "Rollout steps: which update, on which target, for what share of installations, until when.", keep: "With whoever runs rollouts." },
];

const losses = [
  { what: "Content key lost", effect: "You cannot sign new updates.", todo: "Rotate the content key." },
  {
    what: "Content key leaked",
    effect: "Someone who can also reach your app's delivery path could ship content your devices accept.",
    todo: "Rotate at once and check the audit log for update.sign events you did not make.",
  },
  { what: "Fewer root keys lost than the threshold", effect: "You can still rotate.", todo: "Rotate the root keys now, while you still can." },
  {
    what: "A threshold of root keys lost",
    effect: "No new root can be signed for that chain.",
    todo: "Ship a store release with a new embedded root. Old binaries keep their current content but accept nothing new once the content key or root expires.",
  },
  {
    what: "Root keys leaked",
    effect: "An attacker can rotate your keys away.",
    todo: "Rotate the root keys immediately. If the attacker rotated first, ship a store release with a new embedded root.",
  },
];

export default function SigningPage() {
  return (
    <DocPage href="/docs/signing">
      <Note title="Primitives">
        The protocol uses standard primitives: ECDSA P‑256 with SHA-256, DSSE envelopes and roles in the style of TUF.
      </Note>
      <AtAGlance
        items={[
          "Two keys you hold: the content key signs updates, the deployment key signs rollout steps.",
          "A trust root lists your public keys. Devices trust only the root in their store build and roots that chain to it.",
          "Each new root is signed by a threshold of the previous root keys and of its own.",
          "PatchPilot never holds your signing keys, and its signing endpoints refuse any request that contains a private key.",
          "Lose a threshold of root keys and you need a store release with a new embedded root.",
        ]}
      />

      <DocSection id="two-keys" title="Two independent keys">
        <p>
          An update reaches a device only with two signatures from two different keys, both held by you. The content key says what an
          update contains. The deployment key says where it goes and to how many installations. Access to PatchPilot alone cannot ship an
          update; it also takes your keys.
        </p>
        <TwoKeyDiagram />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Key</th>
                <th scope="col">Signs</th>
                <th scope="col">Keep it</th>
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k.role}>
                  <td>
                    <code>{k.role}</code>
                  </td>
                  <td>{k.signs}</td>
                  <td>{k.keep}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Keys are ECDSA P‑256. <code>patchpilot keys generate --out &lt;file&gt;</code> writes the private key with mode 0600 and the public
          key next to it as <code>&lt;file&gt;.pub</code>. A key&apos;s ID is the SHA-256 of its public key.
        </p>
      </DocSection>

      <DocSection id="roots" title="The trust root">
        <p>
          A root is a signed document that lists your public keys and three roles: root, content and deployment. Each role has its key IDs
          and a threshold of signatures it needs. Root keys cannot hold another role. The deployment role also names the channels its keys
          may sign for.
        </p>
        <p>
          Each app has a chain of root versions. Version 1 is signed by its own root keys. Each later version must be signed by a threshold
          of the previous version&apos;s root keys and of its own, so a rotation proves control of both sets. A root expires; the default is
          one year.
        </p>
        <KeyChainDiagram />
        <p>
          Devices trust only the root embedded in their store build (written by <code>patchpilot embed</code>), and from there only roots
          that chain to it. The first upload is trusted on first use by the server, but if someone else uploaded a version 1 first, your
          devices would refuse everything signed under it.
        </p>
        <CodeBlock
          code={`patchpilot keys generate --out root-1.pem
patchpilot keys generate --out root-2.pem
patchpilot keys generate --out content.pem
patchpilot keys generate --out deploy.pem
patchpilot root create --version 1 --root-key root-1.pem.pub --root-key root-2.pem.pub --root-threshold 2 \\
  --content-key content.pem.pub --deployment-key deploy.pem.pub --out root.json
patchpilot sign --type root --key root-1.pem --in root.json --out root.env.json
patchpilot sign --type root --key root-2.pem --in root.env.json --out root.env.json
patchpilot root push root.env.json`}
        />
      </DocSection>

      <DocSection id="server" title="What the server can and cannot do">
        <h3>It can</h3>
        <ul>
          <li>store your public keys, roots and signatures;</li>
          <li>draft the exact bytes of a manifest or a rollout step for you to check and sign;</li>
          <li>serve signed documents and short-lived download links to devices;</li>
          <li>refuse to publish, and pause a deployment, which stops new offers and signs nothing.</li>
        </ul>
        <h3>It cannot</h3>
        <ul>
          <li>sign an update or a rollout step: it never holds your signing keys, and its signing endpoints refuse any request that contains a private key;</li>
          <li>change a signed update or a published step;</li>
          <li>roll out further than the step you signed, or past the maximum the approval covers;</li>
          <li>make a device run anything that does not verify against the root in its store build.</li>
        </ul>
        <p>
          PatchPilot staff tools have no way to create or publish deployments. Every root upload and signature, accepted or refused, is in
          the organization&apos;s audit log. Signing protects integrity, not secrecy: anyone with an app&apos;s organization and app IDs can
          download its signed content.
        </p>
      </DocSection>

      <DocSection id="rotation" title="Rotating keys">
        <h3>A content or deployment key</h3>
        <p>Do this on a schedule, yearly for example, and at once if a key may have leaked.</p>
        <ol>
          <li>Generate the new key.</li>
          <li>
            Run <code>patchpilot root pull --out current.json</code> to see the current version N.
          </li>
          <li>
            Run <code>patchpilot root create --version N+1</code> with the same root keys and the new content or deployment key.
          </li>
          <li>Sign it with a threshold of the current root keys.</li>
          <li>
            <code>patchpilot root push</code> it. From then on the server only accepts signatures from the new key. Updates already signed
            stay valid on devices that have them.
          </li>
          <li>Replace the key in CI and destroy the old private key.</li>
        </ol>
        <p>
          Devices learn of the new root at their next update check, so until then an old content key can still sign content they accept.
          After a suspected leak, push the new root first and publish nothing signed with the old key.
        </p>
        <h3>Root keys</h3>
        <ol>
          <li>Generate the new root keys.</li>
          <li>Build root N+1 listing them.</li>
          <li>Sign it with a threshold of the old root keys and a threshold of the new ones. Both are required.</li>
          <li>Push it, then retire the old root keys once every supported store build embeds a root at N+1 or later.</li>
        </ol>
        <h3>Expiry</h3>
        <p>
          After a root expires, the server refuses new signatures until a newer root is uploaded, and devices refuse new content. Content
          they already run keeps running. Set a reminder a month before the expiry date.
        </p>
      </DocSection>

      <DocSection id="lost-keys" title="Lost or leaked keys">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">What happened</th>
                <th scope="col">Effect</th>
                <th scope="col">What to do</th>
              </tr>
            </thead>
            <tbody>
              {losses.map((l) => (
                <tr key={l.what}>
                  <td>{l.what}</td>
                  <td>{l.effect}</td>
                  <td>{l.todo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          PatchPilot never asks for your update or data signing keys, and the signing endpoints refuse any request that contains a private
          key. The one key you may choose to save is a Play or App Store Connect key for store releases, which PatchPilot stores sealed (see{" "}
          <Link href="/docs/store-releases">Store releases</Link>).
        </p>
      </DocSection>
    </DocPage>
  );
}
