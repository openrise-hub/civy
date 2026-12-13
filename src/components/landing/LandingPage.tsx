"use client";

import type React from "react";
import { LandingNav } from "./LandingNav";
import { HeroWorkbench } from "./HeroWorkbench";
import { TemplateCompareShowcase } from "./TemplateCompareShowcase";
import { ScrollDisciplineBand } from "./ScrollDisciplineBand";
import { EditorialCapabilities } from "./EditorialCapabilities";
import { LandingPricing } from "./LandingPricing";
import { LandingFaqAndFooter } from "./LandingFaqAndFooter";

export function LandingPage(): React.JSX.Element {
  return (
    <div className="civy-editorial-root civy-paper-grid min-h-screen">
      <LandingNav />
      <main>
        <HeroWorkbench />
        <TemplateCompareShowcase />
        <ScrollDisciplineBand />
        <EditorialCapabilities />
        <LandingPricing />
      </main>
      <LandingFaqAndFooter />
    </div>
  );
}
