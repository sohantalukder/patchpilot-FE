import Link from "next/link";

import { CodeBlock } from "../../code-block";
import { DocPage } from "../../doc-page";
import { DocSection } from "../../doc-section";
import { docMetadata } from "../../doc-metadata";

export const metadata = docMetadata(
  "/docs/monitoring/issues",
  "How PatchPilot groups errors into issues, the states, priority and triage tools, search syntax, the issue page, and monitors that alert by email, Slack or webhook.",
);

const search = `is:unresolved is:escalating level:fatal release:4.2.0
"checkout failed" !platform:ios is:unassigned`;

const searchKeys = [
  { key: "is:", values: "unresolved, resolved, ignored, archived, new, ongoing, escalating, regressed, for_review, reviewed, bookmarked, unhandled, handled, assigned, unassigned" },
  { key: "assigned:, priority:, level:, platform:, type:, message:, culprit:", values: "Issue fields" },
  { key: "release:, build:, channel: (or environment:), device:, os:", values: "Fields of the issue's events" },
  { key: "any other key", values: "A custom tag" },
];

export default function MonitoringIssuesPage() {
  return (
    <DocPage href="/docs/monitoring/issues">
      <DocSection id="grouping" title="From errors to issues">
        <p>
          Errors with the same cause are grouped into one issue: by the exception type and the frames from your own code, or by a fingerprint
          you set. When two mechanisms report the same failure, such as a JavaScript fatal error and the native crash behind it, one record is
          kept. Owners and admins can add grouping rules (up to 100) to change how events are grouped, and the issue page explains why an event landed
          where it did.
        </p>
        <p>
          Every event counts toward the issue&apos;s numbers. To save space, each issue keeps its first event and up to 20 events an hour in
          full. Slow cold starts of 5 seconds or more, frozen frames and HTTP calls repeated 5 or more times in one trace become performance
          issues of their own.
        </p>
      </DocSection>

      <DocSection id="states" title="States and priority">
        <ul>
          <li>
            <strong>Unresolved, resolved or ignored.</strong> A new event on a resolved issue reopens it as regressed. Resolve &quot;in the next
            release&quot; to reopen it only for a newer version.
          </li>
          <li>
            <strong>Ignore</strong> until a date, for N more events, or until it escalates.
          </li>
          <li>
            <strong>Sub-states</strong>, worked out when you look: new (first seen in the last 7 days), ongoing, escalating (at least 10 events
            and three times its 7-day average) and regressed.
          </li>
          <li>
            <strong>Priority</strong> is high, medium or low. New issues start high; messages at info level or below start low.
          </li>
          <li>
            <strong>Triage</strong>: assign to a member, comment, bookmark, mark reviewed, merge issues (merging can&apos;t be undone), and
            resolve, ignore or assign many at once. Rules under Code links can assign new issues to the owner of the file that failed.
          </li>
        </ul>
        <p>
          The Issues page opens on Prioritized, with views for review, regressed, escalating, ignored and resolved, and your saved searches. Sort
          by last seen, first seen, events, installations or priority.
        </p>
      </DocSection>

      <DocSection id="search" title="Search">
        <CodeBlock code={search} label="search" />
        <p>
          Terms are <code>key:value</code>, free text or <code>&quot;quoted text&quot;</code>; <code>!</code> negates a term and <code>#128</code>{" "}
          opens an issue by number. Up to 20 terms and 500 characters.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Key</th>
                <th scope="col">Matches</th>
              </tr>
            </thead>
            <tbody>
              {searchKeys.map((k) => (
                <tr key={k.key}>
                  <td>
                    <code>{k.key}</code>
                  </td>
                  <td>{k.values}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="issue-page" title="The issue page">
        <ul>
          <li>The stack trace in your own files, with source lines, every thread, and the cause chain.</li>
          <li>The steps before the error, the device and app state, contexts, tags and how they are spread across events.</li>
          <li>The session&apos;s logs from 15 minutes before the error to a minute after, and the trace it happened in.</li>
          <li>A masked screenshot, the frames before the error, a link to the session replay and any feedback about it, when they exist.</li>
          <li>Suspect commits, the suggested owner, an Open in repository link, and links that open a prefilled GitHub, GitLab or Jira issue.</li>
          <li>Events with older and newer navigation, a recommended event, and the packages the build was made with.</li>
        </ul>
        <p>
          Readable frames need the files on <Link href="/docs/monitoring/symbols">Readable stack traces</Link>; commits and packages come from the
          same CI steps.
        </p>
      </DocSection>

      <DocSection id="monitors" title="Monitors and alerts">
        <p>An app can have up to 50 monitors. PatchPilot checks them every minute and keeps their history for 90 days.</p>
        <ul>
          <li>
            <strong>Issue monitors</strong> fire on a new issue, a regression, an issue that starts escalating, N events in 1 to 168 hours, or N
            installations in 1 to 30 days. Filter by priority, platform or unhandled errors, and set a quiet period of 5 minutes to 7 days per
            issue.
          </li>
          <li>
            <strong>Number monitors</strong> watch any Explore measure over sessions, spans, logs or metrics, such as the crash-free rate, in a
            window of 5 minutes to 24 hours, with critical, warning and resolve levels.
          </li>
          <li>
            <strong>Actions</strong>: email to members, a Slack incoming webhook, or a signed <Link href="/docs/webhooks">webhook</Link> to your
            own endpoint, up to 20 targets. Alerts carry the issue and the numbers, never error messages or log text.
          </li>
        </ul>
        <p>
          <strong>Release guardrail.</strong> Turn it on for a number monitor and, when the monitor goes critical, PatchPilot pauses the
          app&apos;s active deployments. It never rolls back by itself, and only a person resumes the rollout. See{" "}
          <Link href="/docs/rollouts">Rollouts and health</Link>.
        </p>
      </DocSection>
    </DocPage>
  );
}
