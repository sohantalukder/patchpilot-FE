import Link from "next/link";

import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { Note } from "../note";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata(
  "/docs/monitoring",
  "PatchPilot app monitoring: logs, errors, crashes, ANRs and hangs, performance, session replay and user feedback from React Native, Flutter, Android and iOS apps.",
);

const captured = [
  { what: "Errors", how: "Uncaught and caught errors with the cause chain, threads, the last 100 steps before the error, device and app state, and the feature flags in use." },
  { what: "Crashes, ANRs and hangs", how: "Android: uncaught JVM exceptions, and on Android 11 and later the OS exit records for ANRs and, on 12 and later, native crashes. iOS: MetricKit crash and hang reports, delivered at a later launch." },
  { what: "Logs", how: "Your own log lines with a severity and up to 32 attributes, linked to the session and the errors around them." },
  { what: "Sessions", how: "Each foreground session and how it ended, for crash-free rates and release health." },
  { what: "Performance", how: "App starts, screen loads with slow and frozen frames, HTTP timing, and traces, sampled at a rate you set." },
  { what: "Metrics", how: "Counters, distributions and gauges the app records, with up to 10 tags." },
  { what: "Profiles", how: "On Android, the main thread sampled every 10 ms while a traced screen loads." },
  { what: "Screenshots and replay", how: "A masked screenshot and the 30 seconds of frames before an error, and masked session replays. All off by default." },
  { what: "User feedback", how: "A message, and a name and email only if the user types them, optionally about the last error." },
];

const platforms = [
  { name: "React Native", pkg: "@sohantalukder/patchpilot-react-native-monitor", errors: "JavaScript errors and unhandled promise rejections; native crashes through the Kotlin and Swift cores" },
  { name: "Flutter", pkg: "patchpilot_monitor", errors: "Flutter, platform and isolate errors; native crashes through the Kotlin and Swift cores" },
  { name: "Android (Kotlin)", pkg: "io.github.sohantalukder:patchpilot-monitor", errors: "JVM exceptions, ANRs, native crashes" },
  { name: "iOS (Swift)", pkg: "PatchPilotMonitor", errors: "Swift and Objective-C errors you capture, MetricKit crashes and hangs" },
];

const consolePages = [
  { page: "Issues", what: "Errors grouped into issues, with priority, states, assignees, search and an issue page for each." },
  { page: "Logs", what: "Search and a live view, by severity, release, screen, session or any attribute." },
  { page: "Performance", what: "Starts, screens, HTTP calls, traces and Android profiles." },
  { page: "Releases", what: "Crash-free sessions and installations, adoption and new issues per version." },
  { page: "Explore and Dashboards", what: "Your own queries and charts over errors, logs, spans, sessions and metrics." },
  { page: "Replays, Feedback and Sizes", what: "Recorded sessions, messages from users, and build size per version." },
  { page: "Monitors", what: "Alerts by email, Slack or webhook, and a guardrail that pauses a rollout." },
];

const caps = [
  { plan: "Free", records: "10,000", replays: "256 MiB" },
  { plan: "Starter", records: "100,000", replays: "2 GiB" },
  { plan: "Pro", records: "500,000", replays: "10 GiB" },
  { plan: "Business", records: "2,000,000", replays: "50 GiB" },
];

const notSupported = [
  "Native crashes on Android 11 and earlier, and on iOS 13 and earlier. iOS crashes come from MetricKit, so they arrive at the next launch, not at once.",
  "Profiling on iOS, and of Dart or Hermes JavaScript frames.",
  "Tracing into your backend, custom spans from the SDK, time to full display, and rage or dead taps.",
  "Sign-in integrations with GitHub, GitLab or Jira (links to them work), and alerts to Microsoft Teams, Discord, PagerDuty or Opsgenie.",
  "Expo apps.",
];

export default function MonitoringPage() {
  return (
    <DocPage href="/docs/monitoring">
      <DocSection id="overview" title="How it works">
        <p>
          The monitor SDK runs inside your app and collects what you let it: errors and crashes, logs, sessions and, if you turn them on,
          performance data, screenshots and replays. It queues records on the device, sends them in small batches to PatchPilot&apos;s ingest
          service, and the console groups errors into issues, shows their stack traces in your own source, and alerts your team.
        </p>
        <p>
          Nothing is sent until the user has consented and you have turned monitoring on for the app in the console. The app carries no API
          token: each installation gets its own short-lived token, so a token taken from one device can only send data as that device.
        </p>
        <Note title="Status">
          The monitor SDKs are version 0.1.0. Ask <Link href="/support">Support</Link> for the packages. Crash, ANR, hang and performance
          capture have been tested on the Android emulator and the iOS simulator; make sure your privacy policy covers what you collect before
          you ship it to your users.
        </Note>
      </DocSection>

      <DocSection id="captured" title="What it captures">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Data</th>
                <th scope="col">What is sent</th>
              </tr>
            </thead>
            <tbody>
              {captured.map((c) => (
                <tr key={c.what}>
                  <td className="font-medium">{c.what}</td>
                  <td>{c.how}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          The SDK never sends HTTP query strings, headers or bodies, text typed into fields, or the client&apos;s IP address. Passwords,
          tokens, card numbers and email addresses are redacted on the device and again on the server. See{" "}
          <Link href="/docs/monitoring/privacy">Monitoring privacy and retention</Link>.
        </p>
      </DocSection>

      <DocSection id="platforms" title="Platforms">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Platform</th>
                <th scope="col">Package</th>
                <th scope="col">Errors and crashes</th>
              </tr>
            </thead>
            <tbody>
              {platforms.map((p) => (
                <tr key={p.name}>
                  <td className="font-medium">{p.name}</td>
                  <td>
                    <code>{p.pkg}</code>
                  </td>
                  <td>{p.errors}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          React Native and Flutter wrap the same Kotlin and Swift cores as native apps, so native crashes, sessions and the device queue work
          the same everywhere. Android needs minSdk 24 and iOS needs iOS 16. <Link href="/docs/monitoring/setup">Set up monitoring</Link>{" "}
          has the steps for each.
        </p>
      </DocSection>

      <DocSection id="console" title="In the console">
        <p>Each app has a Stability area with these pages:</p>
        <ul>
          {consolePages.map((c) => (
            <li key={c.page}>
              <strong>{c.page}</strong>: {c.what}
            </li>
          ))}
        </ul>
        <p>
          Every role that can see the app can read its monitoring data, except Billing. Screenshots, replays, source lines, user ID hashes and
          feedback contact details need the sensitive-data permission (owners, admins and developers), and each of those reads is audited.
          PatchPilot staff can&apos;t read your monitoring data.
        </p>
      </DocSection>

      <DocSection id="limits" title="Limits">
        <p>Each app can store a number of records per UTC day, set by the plan. Records over the cap are refused and counted in the console.</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Plan</th>
                <th scope="col">Records per app per day</th>
                <th scope="col">Replays per app, 14 days</th>
              </tr>
            </thead>
            <tbody>
              {caps.map((c) => (
                <tr key={c.plan}>
                  <td className="font-medium">{c.plan}</td>
                  <td>{c.records}</td>
                  <td>{c.replays}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul>
          <li>Logs can use at most 80% of the cap, so errors and sessions always get through. Spans, metrics and profiles can use at most 40%.</li>
          <li>At most 100 new issues per app per hour; more go into one overflow issue. Every event is counted, and each issue keeps its first event and up to 20 events an hour.</li>
          <li>Screenshots, frames and files attached to errors: 1 GiB per app over 14 days.</li>
          <li>A record is at most 128 KiB, and a batch at most 256 KiB and 100 records. The device queue holds 1,000 records or 4 MiB.</li>
        </ul>
      </DocSection>

      <DocSection id="not-supported" title="What isn't supported">
        <ul>
          {notSupported.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </DocSection>
    </DocPage>
  );
}
