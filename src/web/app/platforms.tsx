import { SectionHeading } from "./section-heading";
import { PlatformCoverage } from "./visuals/platform-coverage";

/** Which platforms get what, from the product's capability matrix. */
export function Platforms() {
  return (
    <section id="platforms" aria-labelledby="platforms-heading" className="scroll-mt-20 border-t py-20 lg:py-28">
      <SectionHeading
        id="platforms"
        title="One account for every mobile app."
        lead="Code updates for bare React Native. Signed config, flags, resources and UI screens for Flutter, Kotlin, Swift and Kotlin Multiplatform, never replaced native code. App monitoring for React Native, Flutter, Android and iOS."
      />
      <PlatformCoverage />
    </section>
  );
}
