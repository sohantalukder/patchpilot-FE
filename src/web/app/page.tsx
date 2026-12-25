import { FeatureRows } from "./feature-rows";
import { Features } from "./features";
import { Hero } from "./hero";
import { HowItWorks } from "./how-it-works";
import { Limits } from "./limits";
import { Platforms } from "./platforms";
import { SecurityModel } from "./security-model";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export default function HomePage() {
  return (
    <div id="top" className="min-h-dvh bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:text-foreground focus:shadow-md"
      >
        Skip to content
      </a>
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
