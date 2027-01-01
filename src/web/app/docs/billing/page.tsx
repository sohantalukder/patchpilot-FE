import Link from "next/link";

import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { Note } from "../note";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata("/docs/billing", "PatchPilot plans and limits, what a healthy activation is, and what happens when you go over a limit or a payment fails.");

const plans = [
  { name: "Free", price: "$0", apps: "2", activations: "500", seats: "3", analytics: "7 days" },
  { name: "Starter", price: "$9", apps: "5", activations: "25,000", seats: "3", analytics: "30 days" },
  { name: "Pro", price: "$29", apps: "20", activations: "100,000", seats: "10", analytics: "90 days" },
  { name: "Business", price: "$99", apps: "50", activations: "500,000", seats: "25", analytics: "365 days" },
];

export default function BillingPage() {
  return (
    <DocPage href="/docs/billing">
      <Note title="Plan versions">
        Prices are provisional and may change before paid plans open. A subscription keeps the plan version it bought.
      </Note>

      <DocSection id="plans" title="Plans and limits">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Plan</th>
                <th scope="col">Price per month</th>
                <th scope="col">Apps</th>
                <th scope="col">Healthy activations per month</th>
                <th scope="col">Seats</th>
                <th scope="col">Analytics history</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((p) => (
                <tr key={p.name}>
                  <td className="font-medium">{p.name}</td>
                  <td>{p.price}</td>
                  <td>{p.apps}</td>
                  <td>{p.activations}</td>
                  <td>{p.seats}</td>
                  <td>{p.analytics}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Prices are monthly, in US dollars, before tax. You pay on the payment provider&apos;s checkout page, and invoices, payment methods and
          cancellation are handled in the billing portal linked from the Billing page. PatchPilot never sees card details.
        </p>
        <p>
          Signature checks, rollback, withdraw and offline fallback work the same on every plan. An organization without a subscription is
          on Free.
        </p>
      </DocSection>

      <DocSection id="healthy-activation" title="What a healthy activation is">
        <p>
          One healthy activation is one installation confirming one update as healthy: the update started, the app called{" "}
          <code>markHealthy()</code>, and it kept running through the 5-second window. Each installation counts once per update, for the
          life of that update, in the UTC month PatchPilot first received the report.
        </p>
        <p>
          Downloads, starts, rollbacks, failed downloads, update checks and repeated reports are not counted. Only updates that were
          actually rolled out count.
        </p>
        <p>
          Activations are counted from the SDK&apos;s telemetry events, so they are only counted for builds embedded with{" "}
          <code>--telemetry</code> and installations that have not turned events off.
        </p>
      </DocSection>

      <DocSection id="limits" title="How each limit works">
        <ul>
          <li>
            <strong>Apps.</strong> Registering a new app is refused once you have as many as your plan allows.
          </li>
          <li>
            <strong>Seats.</strong> Members plus pending invitations count. Inviting, accepting or promoting someone is refused once they
            reach your plan&apos;s seats. Members with the approver role do not take a seat, so two-person approval on production never
            depends on your plan.
          </li>
          <li>
            <strong>Analytics history.</strong> Usage and health charts cover your plan&apos;s window, and the console says how many days
            it shows.
          </li>
          <li>
            <strong>Healthy activations.</strong> See below.
          </li>
          <li>
            <strong>App monitoring.</strong> Included in every plan, with a daily record cap per app: 10,000 on Free, 100,000 on Starter,
            500,000 on Pro and 2,000,000 on Business. Records over the cap are refused that day and counted in the console; nothing is
            billed. Logs, spans and metrics are kept for your plan&apos;s analytics history, at most 90 days. See{" "}
            <Link href="/docs/monitoring#limits">App monitoring</Link>.
          </li>
        </ul>
        <p>Going over a limit never deletes anything. You keep every app, member and update you already have.</p>
      </DocSection>

      <DocSection id="over-quota" title="Over the activation limit">
        <p>
          When a month&apos;s healthy activations pass your plan&apos;s limit, you have 7 days of grace in which everything works as
          before. After that, new deployments are held until the next month or until you move to a bigger plan.
        </p>
        <p>These always keep working, over the limit or not:</p>
        <ul>
          <li>updates already live on devices, and the delivery API that serves them;</li>
          <li>steps of existing deployments, including expanding a rollout and re-signing before expiry;</li>
          <li>pause, resume and withdraw;</li>
          <li>a rollback: a new deployment of an update that was already published on the same target.</li>
        </ul>
        <p>There is no overage billing. The limit is firm after the grace period.</p>
      </DocSection>

      <DocSection id="payments" title="Failed payments and cancellation">
        <p>
          If a payment fails, the subscription keeps its plan for 14 days from the first failed payment. If it is still unpaid after that,
          the organization counts as Free until payment goes through. A canceled subscription stays on its plan until the end of the period
          you paid for, then moves to Free.
        </p>
      </DocSection>

      <DocSection id="who" title="Who can see and change billing">
        <p>
          Owners, admins and members with the billing role see the plan, usage and invoices. Owners and billing members start checkouts,
          change plans and open the billing portal. API tokens cannot do either.
        </p>
      </DocSection>
    </DocPage>
  );
}
