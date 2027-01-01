import Link from "next/link";

import { CodeBlock } from "../../code-block";
import { DocPage } from "../../doc-page";
import { DocSection } from "../../doc-section";
import { docMetadata } from "../../doc-metadata";

export const metadata = docMetadata(
  "/docs/monitoring/performance",
  "PatchPilot performance monitoring and logs: traces, cold and warm starts, screen loads, slow and frozen frames, HTTP timing, Android profiles, custom metrics, logs, Explore, dashboards and release health.",
);

const metrics = `// React Native
Monitor.increment("checkout.started", 1, { plan: "pro" });
Monitor.distribution("cart.value", 42.5, "none", { currency: "usd" });

// Flutter
Monitor.increment('checkout.started', tags: {'plan': 'pro'});
Monitor.gauge('queue.depth', 12, unit: 'count');`;

const logQuery = `severity:error screen:Checkout release:4.2.0 cartId:c-311`;

export default function MonitoringPerformancePage() {
  return (
    <DocPage href="/docs/monitoring/performance">
      <DocSection id="tracing" title="Traces and sample rates">
        <p>
          Tracing is off until an owner or admin sets the app&apos;s trace rate on the Stability settings, from 0 to 1. A sampled session records
          cold and warm starts, screen loads (<code>addScreen</code>, or Flutter&apos;s navigator observer), taps and HTTP calls as spans of one
          trace. Only the path of a URL is kept: never the query, fragment, headers or body.
        </p>
        <p>
          Screen loads carry frame counts: slow frames take over 1.5 frame intervals, frozen frames over 700 ms. A trace page shows up to 1,000
          spans with the errors and logs inside them.
        </p>
      </DocSection>

      <DocSection id="performance-page" title="The Performance page">
        <ul>
          <li>Cold and warm app starts by release: count, median, p75 and p95.</li>
          <li>Screens: loads, median and p95 load time, slow and frozen frame rates.</li>
          <li>HTTP calls by host and path: count, p95 duration and failure rate.</li>
          <li>Profiles, on Android: the functions with the most time of their own across a screen&apos;s profiles, and a flame graph for each.</li>
        </ul>
        <p>
          Profiles sample the main thread every 10 ms while a traced screen loads, for up to 10 seconds. Set the profile rate in settings; it
          applies to traces that are already sampled. An app built with R8 shows obfuscated names in profiles.
        </p>
      </DocSection>

      <DocSection id="metrics" title="Custom metrics">
        <p>
          Record counters, distributions and gauges from the app, with a unit (none, ms, s, byte, kb, mb, percent or count) and up to 10 tags. A
          device sends at most 120 a minute.
        </p>
        <CodeBlock code={metrics} label="metrics" />
        <p>Chart them in Explore and on dashboards, and alert on them with a number monitor.</p>
      </DocSection>

      <DocSection id="logs" title="Logs">
        <p>
          Logs have a severity (debug, info, warning or error), a body of up to 8 KiB and up to 32 attributes. The Logs page shows 50 at a time
          for today or the last 7, 14 or 30 days, and its live mode checks for new lines every 5 seconds.
        </p>
        <CodeBlock code={logQuery} label="search" />
        <p>
          Search by <code>severity</code>, <code>logger</code>, <code>release</code>, <code>build</code>, <code>channel</code>,{" "}
          <code>device</code>, <code>os</code>, <code>platform</code>, <code>screen</code>, <code>session</code>, <code>installation</code> or
          any attribute. An issue page shows the logs of the same session around each error.
        </p>
      </DocSection>

      <DocSection id="explore" title="Explore and dashboards">
        <p>
          Explore queries errors, logs, spans, sessions and metrics over 1 to 90 days. Count events or installations, or take averages and
          percentiles of spans and metrics, or the crash-free rate of sessions, grouped by one field. Save up to 20 queries.
        </p>
        <p>
          Dashboards hold up to 24 widgets (a number, a line, bars or a table), filtered by period, release, channel and platform. Start from a
          template: Mobile session health, Errors overview or App performance. An app can have 50 dashboards.
        </p>
      </DocSection>

      <DocSection id="releases" title="Release health">
        <p>
          The Releases page shows each version&apos;s crash-free sessions and installations, adoption, session length, new issues and commits, and
          compares two releases. Only sessions from release builds count. A release is adopted once 10% of sessions run it. Sessions that end
          in an ANR, hang or memory kill count as abnormal, not crashed.
        </p>
        <p>
          A number monitor on the crash-free rate can pause a rollout: see{" "}
          <Link href="/docs/monitoring/issues#monitors">Monitors and alerts</Link>.
        </p>
      </DocSection>
    </DocPage>
  );
}
