import { CodeBlock } from "../code-block";

const fields = [
  { f: "format", m: "Always 1." },
  { f: "deliveryUrl", m: "The delivery API. Must be https; plain http works only for localhost, 127.0.0.1 and ::1, for local testing." },
  { f: "organizationId, appId", m: "Your organization and app IDs." },
  { f: "platform", m: "android or ios." },
  { f: "channel", m: "The channel this build follows, for example production." },
  { f: "schema", m: "The schema name and major this build understands. Only revisions of exactly that schema reach it." },
  { f: "defaults", m: "Typed values used until a signed revision arrives: bool, int, double, string or json, up to 500 of them." },
  { f: "root", m: "Your app's current signed root envelope. patchpilot root pull --out root.json downloads it." },
  { f: "appStoreId", m: "Optional, iOS only: the app's numeric App Store ID, which the store update prompt opens." },
];

/** The PatchPilotData.embedded.json example and its fields, shared by the data SDK pages. */
export function EmbeddedFile({ platform }: { platform: "android" | "ios" }) {
  const json = `{
  "format": 1,
  "deliveryUrl": "https://delivery.example.com",
  "organizationId": "<organization uuid>",
  "appId": "<app uuid>",
  "platform": "${platform}",
  "channel": "production",
  "schema": { "name": "main", "major": 2 },
  "defaults": {
    "home.title": { "type": "string", "value": "Welcome" },
    "maxItems": { "type": "int", "value": 20 }
  },
  "root": { "payloadType": "application/vnd.patchpilot.root.v1+json", "payload": "...", "signatures": [] }
}`;
  return (
    <>
      <CodeBlock code={json} label="PatchPilotData.embedded.json" />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Field</th>
              <th scope="col">Meaning</th>
            </tr>
          </thead>
          <tbody>
            {fields.map((x) => (
              <tr key={x.f}>
                <td>
                  <code>{x.f}</code>
                </td>
                <td>{x.m}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        <code>patchpilot data embed</code> writes this file; run it before each store build. Add{" "}
        <code>--app-store-id</code> to an iOS build to set <code>appStoreId</code>. The SDK refuses a file whose root isn&apos;t signed by its
        own root keys or names another app.
      </p>
    </>
  );
}
