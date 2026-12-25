"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import Radar from "./Radar";
import SystemStatus from "./SystemStatus";
import { Languages } from "lucide-react";
import { useLandingLanguage } from "./language";

export default function Hero({ nextScan }: { nextScan: string }) {
  const { isArabic } = useLandingLanguage();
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
          className="flex min-w-0 flex-col items-start text-start"
        >
          {/* Masthead Logo */}
          <div className="mb-3 flex w-full items-center justify-between gap-2 pt-4">
            <h1 lang="en" dir="ltr"
              className="anim-flicker whitespace-nowrap font-px text-landing-bright [text-shadow:0_0_10px_rgba(245,248,255,0.14)] tracking-[0.14em] leading-[0.85] opacity-85"
              style={{ fontSize: "clamp(26px, 7vw, 46px)" }}
            >
              UNI SHARK
            </h1>
            <Link href={isArabic ? "/" : "/ar"} hrefLang={isArabic ? "en" : "ar"}
              lang={isArabic ? "en" : "ar"} dir={isArabic ? "ltr" : "rtl"}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 border border-landing-cyan/25 bg-landing-cyan/5 px-3 text-base text-landing-cyan transition-colors hover:border-landing-cyan hover:bg-landing-cyan/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-landing-cyan">
              <Languages size={17} aria-hidden="true" />
              {isArabic ? "English" : "العربية"}
            </Link>
          </div>

          {/* Small label */}
          <div className="text-[11px] md:text-[13px] tracking-[0.16em] md:tracking-[0.18em] text-landing-cyan/50 font-tech uppercase mb-7 md:mb-10 pl-0">
            {isArabic ? "// متابعة بوابة جامعة الدلتا · DULMS" : "// ACADEMIC PORTAL MONITORING CONSOLE — DULMS · 2026"}
          </div>
          
          {/* Main Headline */}
          <h2 
            className="font-px leading-[1.02] md:leading-[1.05] tracking-[0.02em] text-landing-bright [text-shadow:0_0_8px_rgba(245,248,255,0.08)] mb-7 md:mb-10 pl-0 mt-0 max-w-[900px]"
            style={{ fontSize: isArabic ? "clamp(30px, 4.3vw, 68px)" : "clamp(42px, 6.2vw, 96px)" }}
          >
            {isArabic ? <>كل جديد على<br /><span className="text-[#7dd3fc]">بوابة الجامعة</span><br />يصلك في وقته</> : <>
            <span className="text-[#7dd3fc] font-px select-none inline-block align-baseline relative top-[2px]">&gt;&nbsp;</span>Stop checking<br />
            your university<br />
            <span className="text-[#7dd3fc]">portal</span> by hand.</>}
          </h2>

          {/* Paragraph */}
          <p className="max-w-[68ch] text-[clamp(14px,1.2vw,17px)] leading-relaxed text-[#b8c2ce] font-tech mb-10 md:mb-12 pl-0">
            {isArabic ? <>تابع مواعيد التسليم والاختبارات والغياب والدرجات والتسجيل في مكان واحد. فعّل الفحص التلقائي في <bdi>UniShark</bdi> لتصلك تنبيهات بالتغييرات دون الحاجة لفتح البوابة كل مرة.</> : <>
            <span className="md:hidden">UniShark watches deadlines, absences, grades, and seats, then sends useful alerts.</span>
            <span className="hidden md:inline">Track deadlines, absences, quizzes, grades, and registration changes in one place. Turn on scheduled checks to get alerts without refreshing DULMS.</span>
            </>}
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap gap-4 mb-0 pl-0">
            <Link href="/dashboard" className="btn-primary pr-9">
              {isArabic ? "افتح لوحة المتابعة" : "ENTER DASHBOARD"}
            </Link>
            <a href="#how" className="btn-secondary">
              {isArabic ? "كيف يعمل؟" : "SEE HOW IT WORKS"}
            </a>
            <a href="#reports" className="inline-flex min-h-11 items-center text-sm text-landing-cyan hover:underline">{isArabic ? "تجارب الطلاب" : "Student stories"}</a>
          </div>

          {/* Small DULMS note */}
          <p className="max-w-[540px] text-[12.5px] md:text-[13.5px] leading-relaxed tracking-wide text-[#b8c2ce]/80 font-tech mt-6 pl-0">
            {isArabic ? "صُمّم لبوابة DULMS عام ٢٠٢٦، ويمكن تكييفه مع أنظمة جامعية أخرى." : "Built for DULMS in 2026 and adaptable to other academic portals."}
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


