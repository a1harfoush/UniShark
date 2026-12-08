"use client";

import dynamic from "next/dynamic";
import BootOverlay from "./BootOverlay";
import Ticker from "./Ticker";
import Hero from "./Hero";
import Features from "./Features";
import HowItWorks from "./HowItWorks";
import Alerts from "./Alerts";
import Footer from "./Footer";
import Testimonials from "./Testimonials";
import { useScanClock } from "@/hooks/useScanClock";

const BackgroundCanvas = dynamic(() => import("./BackgroundCanvas"), { ssr: false });

export default function LandingExperience() {
  const { nextScan } = useScanClock();

  return (
    <div className="landing-root min-h-screen font-tech text-landing-bright">
      <a
        href="#hero"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[10000] focus:bg-landing-cyan focus:px-4 focus:py-2 focus:text-sm focus:text-landing-bg focus:font-tech"
      >
        Skip to main content
      </a>

      <BootOverlay />
      <BackgroundCanvas />

      <main className="relative z-[1]">
        <Ticker />
        <Hero nextScan={nextScan} />
        <Features />
        <HowItWorks />
        <Alerts />
        <Testimonials />
        <Footer />
      </main>
    </div>
  );
}
