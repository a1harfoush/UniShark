"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import Radar from "./Radar";
import SystemStatus from "./SystemStatus";

export default function Hero({ nextScan }: { nextScan: string }) {
  const bloomRef = useRef<HTMLDivElement>(null);
  const sonarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onScroll = () => {
      if (motion.matches || window.scrollY > window.innerHeight * 2) return;
      const y = window.scrollY;
      if (bloomRef.current)
        bloomRef.current.style.transform = `translate(-50%, calc(-50% + ${y * 0.28}px))`;
      if (sonarRef.current)
        sonarRef.current.style.transform = `translate(-50%, calc(-50% + ${y * 0.14}px))`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section
      id="hero"
      className="relative flex min-h-screen flex-col overflow-hidden"
    >
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <div
        ref={bloomRef}
        className="pointer-events-none absolute left-1/2 top-1/2 h-[800px] w-[800px] -translate-x-1/2 -translate-y-1/2 [background:radial-gradient(circle,rgba(137,221,255,.025),transparent_70%)]"
      />
      <div
        ref={sonarRef}
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <div className="sonar-ring h-[280px] w-[280px]" />
        <div className="sonar-ring h-[520px] w-[520px] [animation-delay:1.4s]" />
        <div className="sonar-ring h-[780px] w-[780px] [animation-delay:2.8s]" />
      </div>

      {/* Hero Content Grid */}
      <div className="relative z-10 mx-auto flex-1 grid w-full max-w-[1400px] grid-cols-1 lg:grid-cols-[1fr_auto] items-start gap-12 px-6 pt-6 pb-16 md:px-12 md:pt-2 md:pb-12">
        {/* Left Column */}
        <div
          className="flex flex-col items-start text-left pl-0"
        >
          {/* Masthead Logo */}
          <h1 
            className="anim-flicker font-px text-landing-bright [text-shadow:0_0_10px_rgba(245,248,255,0.14)] mb-3 pl-0 pt-[15px] tracking-[0.18em] leading-[0.85] opacity-85"
            style={{ fontSize: "clamp(32px, 4vw, 48px)" }}
          >
            UNI SHARK
          </h1>

          {/* Small label */}
          <div className="text-[11px] md:text-[13px] tracking-[0.16em] md:tracking-[0.18em] text-landing-cyan/50 font-tech uppercase mb-7 md:mb-10 pl-0">
            {"// ACADEMIC PORTAL MONITORING CONSOLE — DULMS · 2026"}
          </div>
          
          {/* Main Headline */}
          <h2 
            className="font-px leading-[1.02] md:leading-[1.05] tracking-[0.02em] text-landing-bright [text-shadow:0_0_8px_rgba(245,248,255,0.08)] mb-7 md:mb-10 pl-0 mt-0 max-w-[900px]"
            style={{ fontSize: "clamp(42px, 6.2vw, 96px)" }}
          >
            <span className="text-[#7dd3fc] font-px select-none inline-block align-baseline relative top-[2px]">&gt;&nbsp;</span>Stop checking<br />
            your university<br />
            <span className="text-[#7dd3fc]">portal</span> by hand.
          </h2>

          {/* Paragraph */}
          <p className="max-w-[68ch] text-[clamp(14px,1.2vw,17px)] leading-relaxed text-[#b8c2ce] font-tech mb-10 md:mb-12 pl-0">
            <span className="md:hidden">UniShark watches deadlines, absences, grades, and seats, then sends useful alerts.</span>
            <span className="hidden md:inline">UniShark watches a university learning portal for deadlines, absences, quizzes, grades, and registration changes, then turns silent updates into dashboards, calendar signals, and alerts.</span>
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap gap-4 mb-0 pl-0">
            <Link href="/dashboard" className="btn-primary pr-9">
              ENTER DASHBOARD
            </Link>
            <a href="#how" className="btn-secondary">
              SEE HOW IT WORKS
            </a>
            <a href="#reports" className="inline-flex min-h-11 items-center text-sm text-landing-cyan hover:underline">Student reports</a>
          </div>

          {/* Small DULMS note */}
          <p className="max-w-[540px] text-[12.5px] md:text-[13.5px] leading-relaxed tracking-wide text-[#b8c2ce]/80 font-tech mt-6 pl-0">
            <span className="md:hidden">Built for DULMS; adaptable to other academic portals.</span>
            <span className="hidden md:inline">Originally built for DULMS in 2026. Designed around one real portal, but the monitoring architecture can be adapted to other academic systems.</span>
          </p>
        </div>

        {/* Right Column */}
        <div
          className="flex flex-col items-center gap-4 lg:w-[500px] lg:pt-0"
        >
          <div className="w-full flex justify-center">
            <Radar />
          </div>
          <div className="w-full">
            <SystemStatus nextScan={nextScan} />
          </div>
        </div>
      </div>
    </section>
  );
}


