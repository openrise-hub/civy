"use client";

import type React from "react";
import { LandingNav } from "./LandingNav";
import { HeroWorkbench } from "./HeroWorkbench";
import { EditorialThesis } from "./EditorialThesis";
import { TemplateCompareShowcase } from "./TemplateCompareShowcase";
import { CapabilitiesConsole } from "./CapabilitiesConsole";
import { WorkflowComparison } from "./WorkflowComparison";
import { LandingPricing } from "./LandingPricing";
import { LandingFaqAndFooter } from "./LandingFaqAndFooter";

export function LandingPage(): React.JSX.Element {
  return (
    <div className="civy-editorial-root min-h-screen">
      <LandingNav />
      <main>
        <HeroWorkbench />
        <EditorialThesis />
        <TemplateCompareShowcase />
        <CapabilitiesConsole />
        <WorkflowComparison />
        <LandingPricing />
      </main>
      <LandingFaqAndFooter />
    </div>
  );
}
