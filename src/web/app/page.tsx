import { FeatureRows } from "./feature-rows";
import { Features } from "./features";
import { Hero } from "./hero";
import { HowItWorks } from "./how-it-works";
import { Limits } from "./limits";
import { Platforms } from "./platforms";
import { SecurityModel } from "./security-model";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { SkipLink } from "./skip-link";

export default function HomePage() {
  return (
    <div id="top" className="min-h-dvh bg-background">
      <SkipLink />
      <SiteHeader />
      <main id="main">
        <Hero />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <FeatureRows />
          <Features />
          <HowItWorks />
          <SecurityModel />
          <Platforms />
          <Limits />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
