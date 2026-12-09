import type React from "react";
import { Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import { LandingStage } from "@/components/landing/LandingStage";
import "@/components/landing/landing-stage.css";

const instrumentSerif = Instrument_Serif({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-civy-display",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-civy-sans",
  display: "swap",
});

export default function Home(): React.JSX.Element {
  return (
    <div
      className={`${instrumentSerif.variable} ${plusJakartaSans.variable}`}
      style={{ fontFamily: "var(--font-civy-sans), system-ui, sans-serif" }}
    >
      <LandingStage />
    </div>
  );
}
