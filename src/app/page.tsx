"use client";

import type React from "react";
import { Manrope } from "next/font/google";
import { LandingNavHero } from "@/components/landing/LandingNavHero";
import { LandingFeaturesAndSteps } from "@/components/landing/LandingFeaturesAndSteps";
import { LandingPricingAndFooter } from "@/components/landing/LandingPricingAndFooter";

const manrope = Manrope({ subsets: ["latin"] });

export default function Home(): React.JSX.Element {
  return (
    <div
      className={`min-h-screen bg-[var(--landing-bg)] text-[var(--landing-text)] selection:bg-[var(--landing-accent)] selection:text-[var(--landing-brand)] ${manrope.className}`}
    >
      <LandingNavHero />
      <LandingFeaturesAndSteps />
      <LandingPricingAndFooter />
    </div>
  );
}
