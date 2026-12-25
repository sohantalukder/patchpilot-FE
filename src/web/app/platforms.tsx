import { SectionHeading } from "./section-heading";

type Row = { platform: string; scope: string; status: string; tone: "info" | "neutral" | "danger" };

const rows: Row[] = [
  { platform: "Bare React Native", scope: "Signed JavaScript (Hermes) bundle and assets, Android and iOS", status: "In development", tone: "info" },
  { platform: "Flutter", scope: "Signed resources, config and flags; no Dart code", status: "Planned, data only", tone: "neutral" },
  { platform: "Kotlin Multiplatform", scope: "Shared config, flags and resources", status: "Planned, data only", tone: "neutral" },
  { platform: "Native Android", scope: "App-read assets, config and flags", status: "Planned, data only", tone: "neutral" },
  { platform: "Native iOS", scope: "App-read assets, config and flags", status: "Planned, data only", tone: "neutral" },
  { platform: "Expo", scope: "No Expo dependency or protocol", status: "Not supported", tone: "danger" },
];

const toneClass: Record<Row["tone"], string> = {
  info: "bg-info-soft text-info",
  neutral: "bg-neutral-soft text-neutral",
  danger: "bg-danger-soft text-destructive",
};

/** Which platforms get what, from the product's capability matrix. */
export function Platforms() {
  return (
    <section id="platforms" aria-labelledby="platforms-heading" className="scroll-mt-20 border-t py-20 lg:py-28">
      <SectionHeading
        id="platforms"
        eyebrow="Platforms"
        title="React Native first. Data everywhere else."
        lead="One React Native line comes first, tested on real devices. Other platforms get signed data, never replaced native code."
      />
      <div className="mt-12 overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">What PatchPilot updates on each platform</caption>
          <thead>
            <tr className="bg-muted/50 text-left text-xs text-muted-foreground">
              <th scope="col" className="h-10 px-4 font-medium">Platform</th>
              <th scope="col" className="h-10 px-4 font-medium">What can update</th>
              <th scope="col" className="hidden h-10 px-4 font-medium sm:table-cell">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.platform} className="border-t">
                <th scope="row" className="px-4 py-3 text-left align-top font-medium">
                  {r.platform}
                  <span className={`mt-1.5 flex w-fit whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium sm:hidden ${toneClass[r.tone]}`}>{r.status}</span>
                </th>
                <td className="px-4 py-3 text-muted-foreground">{r.scope}</td>
                <td className="hidden px-4 py-3 sm:table-cell">
                  <span className={`inline-flex whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${toneClass[r.tone]}`}>{r.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
