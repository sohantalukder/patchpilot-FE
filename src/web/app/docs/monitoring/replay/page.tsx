import Link from "next/link";

import { CodeBlock } from "../../code-block";
import { DocPage } from "../../doc-page";
import { DocSection } from "../../doc-section";
import { Note } from "../../note";
import { docMetadata } from "../../doc-metadata";

export const metadata = docMetadata(
  "/docs/monitoring/replay",
  "Masked screenshots and the frames before an error, session replay, and in-app user feedback with PatchPilot monitoring: what they capture, how they are masked and how to turn them on.",
);

const feedback = `// React Native
Monitor.captureFeedback("The pay button did nothing", { email, errorId: Monitor.lastErrorId() });

// Flutter: a ready-made dialog, optionally about the last error
showMonitorFeedback(context, aboutLastError: true);`;

export default function MonitoringReplayPage() {
  return (
    <DocPage href="/docs/monitoring/replay">
      <DocSection id="switches" title="Four switches">
        <p>Screenshots, frames and replays are off by default. One is taken only when all four of these allow it:</p>
        <ol>
          <li>
            The build: the embedded file was written with <code>--allow-screenshot</code> or <code>--allow-video</code>.
          </li>
          <li>The console: an owner or admin turned it on for the app, and for replay set a sample rate above 0.</li>
          <li>The user: consent is granted.</li>
          <li>
            The app: it called <code>startCapture()</code> for the screens in question, and not <code>stopCapture()</code> since.
          </li>
        </ol>
        <Note title="Masking is best effort" tone="caution">
          Text, inputs and images are masked, and secure fields, web views, video, camera views and Android windows marked secure are always
          masked. A view the SDK doesn&apos;t recognise, such as one that draws its own text, can still show: mask it yourself with{" "}
          <code>mask(view)</code>, or <code>MonitorMask</code> in Flutter. Check your screens before you turn capture on.
        </Note>
      </DocSection>

      <DocSection id="screenshots" title="Screenshots and frames with errors">
        <p>
          With screenshots on, an error carries one masked JPEG of the screen at that moment, up to 1,280 px on its long side, and an outline of
          the views without their text. With video on, it also carries the 30 seconds of frames before the error: at most one a second, 480 px,
          unchanged frames skipped. Nothing is encoded as video on the device.
        </p>
        <p>
          If the screen changes while it is being captured, or masking fails, the screenshot is dropped. React Native has no per-view mask or
          unmask yet, and Flutter errors have no view outline.
        </p>
      </DocSection>

      <DocSection id="replay" title="Session replay">
        <p>
          Set the replay rate (0 to 1) and a share of sessions is recorded while the app is in the foreground: masked frames at most once a
          second, sent in segments of 30 frames or 30 seconds, up to 30 minutes a session. The Replays page lists recorded sessions; the player
          has a scrubber with each error marked, and an issue links to the replay of its session.
        </p>
        <p>Replays are kept 14 days, within a storage cap per plan (see <Link href="/docs/monitoring#limits">Limits</Link>).</p>
      </DocSection>

      <DocSection id="feedback" title="User feedback">
        <p>
          Send a message from the user, with a name and an email only if they typed them, and optionally the ID of the error it is about. Build
          your own form with <code>captureFeedback</code> on any platform, or use Flutter&apos;s dialog.
        </p>
        <CodeBlock code={feedback} label="feedback" />
        <p>
          Messages go through the same redaction as logs. The Feedback page lists them, open or resolved, and the issue page shows the feedback
          about its errors. Names and emails need the sensitive-data permission to read. Feedback is kept 90 days.
        </p>
      </DocSection>

      <DocSection id="who" title="Who can see them">
        <p>
          Screenshots, frames, replays and view outlines need the sensitive-data permission (owners, admins and developers), and each view is
          audited. See <Link href="/docs/monitoring/privacy">Monitoring privacy and retention</Link>.
        </p>
      </DocSection>
    </DocPage>
  );
}
