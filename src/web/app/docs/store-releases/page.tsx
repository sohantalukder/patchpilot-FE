import Link from "next/link";

import { CodeBlock } from "../code-block";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { Note } from "../note";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata("/docs/store-releases", "Upload, promote and roll out store builds on Google Play and App Store Connect from the PatchPilot CLI, with a second approver for production.");

const android = `export PATCHPILOT_PLAY_KEY_FILE=~/keys/play-service-account.json

# Upload to a testing track (internal, alpha, beta or a custom closed track)
patchpilot store upload --platform android --file app.aab --track internal --version 1.2.0

# Promote version code 45 to production for 10% of users, with in-app update priority 3
patchpilot store promote --platform android --to production --version-code 45 --rollout 10 --priority 3

# Widen, pause, resume or finish the production rollout
patchpilot store rollout --platform android --percent 50
patchpilot store rollout --platform android --pause
patchpilot store rollout --platform android --resume --percent 50
patchpilot store rollout --platform android --complete`;

const ios = `export PATCHPILOT_ASC_KEY_FILE=~/keys/AuthKey_ABC123.p8
export PATCHPILOT_ASC_KEY_ID=ABC123
export PATCHPILOT_ASC_ISSUER_ID=69a6de70-0000-0000-0000-000000000000

# Upload to TestFlight and add the processed build to a group
patchpilot store upload --platform ios --file app.ipa --version 1.2.0 --build 45 --testflight-group "Beta testers"

# Submit for review, with Apple's 7-day phased release once it's approved
patchpilot store submit --platform ios --version 1.2.0 --build 45 --phased

# Pause, resume or finish the phased release
patchpilot store rollout --platform ios --version 1.2.0 --pause
patchpilot store rollout --platform ios --version 1.2.0 --complete`;

const approval = `$ patchpilot store promote --platform android --to production --version-code 45 --rollout 10
Approval needed to promote version code 45 to production at 10%.
Request <request id> (digest <sha-256>), expires 2027-01-02 10:00 UTC.
Ask another member to approve it in the console (the app's Store page), then run the same command with --request <request id>
$ echo $?
3

# After someone approves it:
$ patchpilot store promote --platform android --to production --version-code 45 --rollout 10 --request <request id>`;

export default function Page() {
  return (
    <DocPage href="/docs/store-releases">
      <DocSection id="overview" title="How it works">
        <p>
          The <code>patchpilot store</code> commands upload your store build and move it through Google Play or App Store Connect with your
          own store key. The <code>.aab</code> or <code>.ipa</code> and the key go straight from your machine or CI to Google or Apple.
          PatchPilot receives only a report of what changed, and the app&apos;s <strong>Store</strong> page in the console shows it. This
          works for every supported framework: bare React Native, Flutter, native and Kotlin Multiplatform apps. The store commands have
          been tested against simulated Google Play and App Store Connect APIs, not yet the live ones.
        </p>
        <p>
          You can also save the key in PatchPilot. The console then reads live status from the store every 30 minutes and lets release
          managers change a rollout from the Store page. Saving a key is optional; the CLI does everything without one. See{" "}
          <a href="#saved-keys">Saved key or CLI only</a> for what each choice means.
        </p>
        <p>
          PatchPilot uses the official store APIs only. It never cancels a review that is already in progress, and on iOS it stops at
          &quot;submitted for review&quot;: what happens after Apple approves follows your App Store Connect settings or the phased release.
        </p>
      </DocSection>

      <DocSection id="google-play" title="Set up Google Play">
        <ol>
          <li>
            Create the app in Play Console and upload its first build by hand. Google&apos;s API can&apos;t create an app or publish one that
            has never had a release.
          </li>
          <li>
            In Google Cloud, enable the Google Play Android Developer API, create a service account and download its JSON key. Keep the key
            in your secret store or CI secrets, never in the repository.
          </li>
          <li>
            In Play Console, under <strong>Users and permissions</strong>, invite the service account&apos;s email and give it this app only,
            with the fewest permissions that do the job:
            <ul>
              <li>
                <strong>Release apps to testing tracks</strong> for uploads to internal, closed and open testing.
              </li>
              <li>
                <strong>Release to production, exclude devices, and use Play App Signing</strong> only if this key should promote to
                production and change the production rollout.
              </li>
            </ul>
          </li>
          <li>
            Use a separate service account for each app if you can, so one leaked key reaches one app. A CI key that only uploads to
            testing tracks doesn&apos;t need the production permission.
          </li>
        </ol>
      </DocSection>

      <DocSection id="app-store-connect" title="Set up App Store Connect">
        <ol>
          <li>
            Under <strong>Users and Access → Integrations → App Store Connect API</strong>, create a <strong>team key</strong>. PatchPilot
            doesn&apos;t support individual keys, which have no issuer ID.
          </li>
          <li>
            Pick the role. Uploading builds needs <strong>Developer</strong>. Submitting for review and controlling the phased release need{" "}
            <strong>App Manager</strong>. Apple changes what each role may do from time to time, so check Apple&apos;s current role table
            before you choose, and pick the lowest role that covers what this key is for.
          </li>
          <li>
            Download the <code>.p8</code> file. Apple offers it only once. Note the key ID and the issuer ID shown on the same page.
          </li>
        </ol>
        <Note tone="caution" title="Version and build are required">
          The CLI doesn&apos;t read the version from the <code>.ipa</code>, so <code>upload</code> and <code>submit</code> always take{" "}
          <code>--version</code> and <code>--build</code>, the same values as <code>CFBundleShortVersionString</code> and{" "}
          <code>CFBundleVersion</code>.
        </Note>
      </DocSection>

      <DocSection id="cli" title="Release from the CLI">
        <p>
          Run these in a project linked with <code>patchpilot init</code>. The API token needs <code>store:read</code>, and{" "}
          <code>store:write</code> to report what changed. Pass the key with <code>--key</code> (and <code>--key-id</code> and{" "}
          <code>--issuer-id</code> for Apple), or set the environment variables shown. The CLI reads the key file only to call the store; it
          never saves, prints or sends it.
        </p>
        <CodeBlock code={android} label="Google Play" />
        <CodeBlock code={ios} label="App Store Connect" />
        <p>
          Uploads go only to Play testing tracks and TestFlight. Production goes through <code>promote</code> on Android and{" "}
          <code>submit</code> on iOS. <code>patchpilot store status</code> prints what PatchPilot has recorded. Every flag is in the{" "}
          <Link href="/docs/cli#store">CLI reference</Link>.
        </p>
      </DocSection>

      <DocSection id="approvals" title="Production approvals">
        <p>
          A production step is anything on Play&apos;s production track and every iOS submission or phased release change. By default each
          one needs a second member&apos;s approval. Owners turn this rule on or off for each platform on the Store page.
        </p>
        <p>
          When the rule applies, the CLI asks PatchPilot first. PatchPilot records a request, and the CLI prints its ID, the SHA-256 digest of
          exactly what will change and when it expires, then exits with code 3. Treat exit code 3 in CI as &quot;waiting&quot;, not as a
          failure.
        </p>
        <CodeBlock code={approval} label="sh" />
        <ul>
          <li>An owner, admin or approver approves it on the Store page. The person who asked can&apos;t approve their own request.</li>
          <li>Approving needs a sign-in within the last 10 minutes; the console asks you to sign in again if it&apos;s older.</li>
          <li>A request expires 7 days after it was made, and it can be run once.</li>
          <li>
            With <code>--request</code>, the CLI checks that the approved request names exactly the change this command would make, refuses a
            mismatch, then runs it and reports the result.
          </li>
        </ul>
      </DocSection>

      <DocSection id="saved-keys" title="Saved key or CLI only">
        <p>
          <strong>CLI only</strong> is the default. The key stays on your machine or CI, and PatchPilot sees only what the CLI reports. The
          Store page shows those reports and the approval requests.
        </p>
        <p>
          <strong>Saved key.</strong> An owner or admin uploads the key on the Store page. PatchPilot seals it and never shows it again; you
          see only the service account email, or the key ID and issuer. PatchPilot checks the key, syncs release status every 30 minutes and
          on demand, and runs the rollout actions members queue from the console. If saving keys is off on the server, the Store page says
          so and the CLI keeps working.
        </p>
        <Note tone="caution" title="Syncing opens a Play edit">
          To read Play&apos;s tracks, a sync opens an edit and deletes it without committing anything. Play allows one open edit per account,
          so a sync that runs while another tool has an edit open can end that tool&apos;s edit, and its next call fails. The CLI retries an
          ended edit once.
        </Note>
      </DocSection>

      <DocSection id="limits" title="What PatchPilot can't enforce">
        <p>
          In CLI-only mode, the approval is a rule your team follows through the CLI. Anyone who holds the store key can make the same change
          in Play Console, App Store Connect or their own script, and PatchPilot can&apos;t stop them or see it happen. If you need the second
          approver enforced, save the key in PatchPilot and keep it out of members&apos; hands, so the only way to change production is
          through an approved request.
        </p>
        <p>
          The Store page shows what the CLI reported or what the last sync read. A change made in the store&apos;s own console shows up after
          the next sync with a saved key, and never in CLI-only mode.
        </p>
        <p>
          Store listings and metadata, screenshots, pricing, creating Play apps, device exclusions and replies to App Review are not part of
          PatchPilot. Do those in the store&apos;s console.
        </p>
      </DocSection>
    </DocPage>
  );
}
