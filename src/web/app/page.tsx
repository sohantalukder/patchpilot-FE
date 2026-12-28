import { FeatureRows } from "./feature-rows";
import { Hero } from "./hero";
import { JsonLd } from "./json-ld";
import { HowItWorks } from "./how-it-works";
import { Limits } from "./limits";
import { Platforms } from "./platforms";
import { ProductPreview } from "./product-preview";
import { RolloutSection } from "./rollout-section";
import { SecurityModel } from "./security-model";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { siteDescription, siteName, siteUrl } from "./site";
import { SkipLink } from "./skip-link";

export default function HomePage() {
  return (
    <div id="top" className="min-h-dvh bg-background">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "Organization", name: siteName, url: siteUrl, logo: `${siteUrl}/icon.svg` },
            {
              "@type": "SoftwareApplication",
              name: siteName,
              url: siteUrl,
              applicationCategory: "DeveloperApplication",
              operatingSystem: "Android, iOS",
              description: siteDescription,
            },
          ],
        }}
      />
      <SkipLink />
      <SiteHeader />
      <main id="main">
        <Hero />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="-mt-28 overflow-x-clip lg:-mt-36 xl:-mx-16">
            <ProductPreview />
          </div>
          <FeatureRows />
          <HowItWorks />
          <SecurityModel />
          <RolloutSection />
          <Platforms />
          <Limits />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
