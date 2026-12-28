import { buttonVariants } from "@patchpilot/ui/components/button";
import Link from "next/link";

import { consoleUrl, signInUrl, signUpUrl } from "../../console-url";
import { StepStrip, quickstartSteps } from "../../visuals/step-strip";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { Note } from "../note";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata(
  "/docs/get-started",
  "Create a PatchPilot account and organization, invite your team, make an API token for the CLI and turn on two-factor.",
);

const scopes = [
  { scope: "apps:read", lets: "Read apps, runtimes and releases." },
  { scope: "releases:write", lets: "Register store builds and their runtimes." },
  { scope: "artifacts:write", lets: "Upload update files: bundles and assets." },
  { scope: "updates:write", lets: "Draft updates and submit their signatures." },
  { scope: "roots:write", lets: "Upload signed trust roots, for key rotation." },
  { scope: "deployments:write", lets: "Create deployments, prepare and publish signed steps." },
  { scope: "org:read", lets: "Read the organization's name." },
];

function AccountLinks() {
  if (!consoleUrl) {
    return (
      <Note title="Sign in from your team's console">
        Create an account or sign in at the console address your team uses. If you don&apos;t have it, ask{" "}
        <Link href="/support">Support</Link>.
      </Note>
    );
  }
  return (
    <div className="flex flex-wrap gap-3">
      <a href={signUpUrl} className={buttonVariants()}>
        Create an account
      </a>
      <a href={signInUrl} className={buttonVariants({ variant: "outline" })}>
        Sign in
      </a>
    </div>
  );
}

export default function GetStartedPage() {
  return (
    <DocPage href="/docs/get-started">
      <StepStrip steps={quickstartSteps} label="From account to first update" />
      <DocSection id="create-account" title="Create an account">
        <p>
          Your account belongs to you, not to an organization, so one sign-in works for every organization you join. Create an account opens
          the sign-in provider&apos;s sign-up form. PatchPilot never sees your password.
        </p>
        <AccountLinks />
      </DocSection>

      <DocSection id="sign-in" title="Sign in">
        <p>Every sign-in has a second step after your password:</p>
        <ul>
          <li>If you set up an authenticator app, you enter a code from it and go straight in.</li>
          <li>
            Otherwise PatchPilot emails a 6-digit code to your verified address. It expires after 10 minutes. Five wrong codes end the
            attempt, and you can ask for up to three new codes, 30 seconds apart.
          </li>
        </ul>
        <p>
          You can turn the emailed code off for yourself in Settings, Security. Turning it off needs a sign-in from the last 10 minutes that
          used a second step. With it off, a sign-in without an authenticator app needs only your password, so anyone who learns your
          password can sign in as you. Approvals and other sensitive actions still send a code, whatever this setting says.
        </p>
        <p>A console session ends after 30 minutes without activity, and after 12 hours at most.</p>
      </DocSection>

      <DocSection id="create-organization" title="Create an organization">
        <p>
          After you sign in, the console lists your organizations. Under Create an organization, give it a name of 1 to 100 characters. You
          become its owner. A new organization is on the Free plan; see <Link href="/docs/billing">Plans and billing</Link> for its limits.
        </p>
        <p>
          Apps, members, API tokens and the audit log all belong to one organization, and nothing in one organization can point into
          another. If you work for two companies, make two organizations.
        </p>
      </DocSection>

      <DocSection id="invite" title="Invite your team">
        <p>
          Owners and admins invite people from Settings, Members. Enter one email address and a role, then create the invitation. The console
          shows a one-time link: copy it and send it to the person yourself. The link is shown only once, works for 7 days, and only for the
          person who signs in with that verified email.
        </p>
        <p>
          An invitation can carry any role except owner. An admin cannot give anyone the owner role; an owner can promote a member later.
          What each role can do is in <Link href="/docs/concepts#roles">Concepts</Link>.
        </p>
        <p>
          Production deployments need a second person to approve them, so a team that ships to production needs at least two members who
          can approve: owners, admins or approvers. Approvers do not take a seat on your plan.
        </p>
      </DocSection>

      <DocSection id="api-token" title="Make an API token for the CLI">
        <p>
          The CLI and CI use an organization API token, never your console sign-in. Owners and admins create tokens under API tokens in the
          organization&apos;s sidebar. Give the token a name, a lifetime of 7, 30, 90, 180 or 365 days, and the scopes it needs. The token
          starts with <code>ppat_</code> and is shown only once, so copy it straight into your password manager or CI secrets.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Scope</th>
                <th scope="col">Lets the token</th>
              </tr>
            </thead>
            <tbody>
              {scopes.map((s) => (
                <tr key={s.scope}>
                  <td>
                    <code>{s.scope}</code>
                  </td>
                  <td>{s.lets}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          The form starts with <code>apps:read</code> and <code>releases:write</code> ticked, which is what <code>patchpilot doctor</code>{" "}
          checks for. The <Link href="/docs/quickstart">quickstart</Link> also needs <code>artifacts:write</code>, <code>roots:write</code>,{" "}
          <code>updates:write</code> and <code>deployments:write</code>. In CI, give each job its own token with only the scopes that job
          uses; see <Link href="/docs/ci#tokens">GitHub Actions</Link>.
        </p>
        <p>
          The API also has <code>data:read</code> and <code>data:write</code> for remote config and flags, and <code>store:read</code> and{" "}
          <code>store:write</code> for store releases. The console&apos;s token form does not offer these four.
        </p>
        <p>
          A token acts for one organization and only within its scopes. No token can approve a deployment or touch billing; those always
          need a person signed in to the console.
        </p>
      </DocSection>

      <DocSection id="two-factor" title="Turn on two-factor">
        <p>
          In Settings, Security, choose Turn on next to Two-factor authentication. The sign-in provider walks you through adding an
          authenticator app and asks for a code from it. PatchPilot stores no factor secret. After that, your sign-ins use the app instead of
          an emailed code. Changing or removing the app happens on the sign-in provider&apos;s page, linked from the same row.
        </p>
        <p>
          Approving deployments and store actions, granting support access and exporting data all need a sign-in from the last 10 minutes
          that proved a second step. In production either an authenticator code or an emailed code counts, and the console offers a fresh
          sign-in when yours is too old. An authenticator app is faster than an emailed code and works offline.
        </p>
      </DocSection>

      <DocSection id="next" title="Next: the quickstart">
        <p>
          With an organization and a token, follow the <Link href="/docs/quickstart">quickstart</Link> to register an app, make your keys and
          ship a first signed update to a test device.
        </p>
      </DocSection>
    </DocPage>
  );
}
