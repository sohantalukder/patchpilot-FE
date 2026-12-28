import { SectionHeading } from "./section-heading";
import { PlatformCards } from "./visuals/platform-cards";
import { PlatformCoverage } from "./visuals/platform-coverage";

/** Which platforms get what, from the product's capability matrix. */
export function Platforms() {
  return (
    <section id="platforms" aria-labelledby="platforms-heading" className="scroll-mt-20 border-t py-20 lg:py-28">
      <SectionHeading
        id="platforms"
        eyebrow="Platforms"
        title="React Native first. Data everywhere else."
        lead="React Native gets signed code updates and data. Other platforms get signed data, never replaced native code."
      />
      <PlatformCoverage />
      <div className="mt-12">
        <PlatformCards />
      </div>
    </section>
  );
}
