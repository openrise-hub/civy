import type React from "react";
import { LandingStage } from "@/components/landing/LandingStage";
import "@/components/landing/landing-stage.css";

export default function Home(): React.JSX.Element {
  return (
    <div style={{ fontFamily: "var(--font-civy-sans), system-ui, sans-serif" }}>
      <LandingStage />
    </div>
  );
}
