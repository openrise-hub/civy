"use client";

import type React from "react";
import { LandingNav } from "./LandingNav";
import { HeroWorkbench } from "./HeroWorkbench";
import { TemplateCompareShowcase } from "./TemplateCompareShowcase";
import { ScrollDisciplineBand } from "./ScrollDisciplineBand";
import { EditorialCapabilities } from "./EditorialCapabilities";
import { LandingPricing } from "./LandingPricing";
import { LandingFaqAndFooter } from "./LandingFaqAndFooter";
import { InteractivePaperGrid } from "./InteractivePaperGrid";

export function LandingPage(): React.JSX.Element {
  return (
    <div className="civy-editorial-root min-h-screen">
      <LandingNav />
      <main>
        <HeroWorkbench />
        <TemplateCompareShowcase />
        <div data-nav-surface="light" className="relative">
          <InteractivePaperGrid />
          <div className="relative z-10">
            <ScrollDisciplineBand />
            <EditorialCapabilities />
            <LandingPricing />
          </div>
        </div>
      </main>
      <LandingFaqAndFooter />
    </div>
  );
}
