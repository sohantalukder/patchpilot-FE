import { ImageResponse } from "next/og";

export const alt = "PatchPilot: signed over-the-air updates for React Native";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The link preview for every page: the product name and what it does, on the site's dark band. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(242,84,27,0.28), rgba(9,9,11,1) 70%)",
          backgroundColor: "#09090b",
          color: "#fafafa",
        }}
      >
        <div style={{ fontSize: 36, fontWeight: 600, letterSpacing: -0.5 }}>PatchPilot</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 68, fontWeight: 600, lineHeight: 1.1, letterSpacing: -1.5, maxWidth: 980 }}>
            Signed over-the-air updates for React Native
          </div>
          <div style={{ fontSize: 30, color: "#a1a1aa", maxWidth: 980 }}>
            Your keys, staged rollouts, approvals and automatic rollback. Signed config and flags for native and Flutter apps.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
