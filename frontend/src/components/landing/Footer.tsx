"use client";

import { useLandingLanguage } from "./language";
import Link from "next/link";

const ARABIC_GLOSSARY = [
  { term: "DULMS", meaning: "بوابة التعلّم الإلكتروني بجامعة الدلتا التي صُمّم لها UniShark." },
  { term: "قارئ البوابة", meaning: "الجزء الذي يتعامل مع صفحات الجامعة ويستخرج بياناتك منها باستخدام Selenium." },
  { term: "مقارنة الفحوصات", meaning: "مقارنة البيانات الحالية بآخر فحص ناجح لمعرفة ما تغيّر." },
  { term: "إرسال التنبيهات", meaning: "توصيل التحديثات إليك عبر تيليجرام أو ديسكورد أو البريد الإلكتروني." },
];

const GLOSSARY = [
  {
    term: "DULMS",
    meaning: "The university learning portal UniShark was originally built for.",
  },
  {
    term: "Portal adapter",
    meaning: "The part of the system that understands one specific university portal using Selenium.",
  },
  {
    term: "Snapshot diff",
    meaning: "Comparing the latest portal state against the previous saved state to find changes.",
  },
  {
    term: "Dispatch layer",
    meaning: "The system that routes and sends detected changes to Discord, Telegram, or email.",
  },
];

export default function Footer() {
  const { isArabic } = useLandingLanguage();
  const glossary = isArabic ? ARABIC_GLOSSARY : GLOSSARY;
  return (
    <footer className="relative border-t border-landing-cyan/15 bg-landing-bg-deep overflow-hidden">
      <div aria-hidden="true" className="grid-bg pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(72,200,239,.13),transparent_65%)]" />
      <div className="pointer-events-none absolute inset-0 [background:radial-gradient(ellipse_80%_100%_at_50%_120%,rgba(137,221,255,.04),transparent_60%)] z-[1]" />

      {/* Main content grid */}
      <div className="relative z-10 mx-auto max-w-[1240px] px-6 py-12 md:px-12 grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        
        {/* Column 1: Glossary */}
        <div
          className="border border-landing-cyan/10 bg-[rgba(9,12,18,0.42)] p-6 backdrop-blur-sm flex flex-col justify-between"
        >
          <div>
            <div className="mb-2 text-[11px] tracking-[0.2em] text-landing-cyan/50 font-bold uppercase">{isArabic ? "// المصطلحات" : "// GLOSSARY"}</div>
            <h3 className="font-px text-[24px] text-landing-bright leading-none mb-3">{isArabic ? "كيف يعمل النظام؟" : "Understanding the Stack"}</h3>
            <p className="hidden text-[13px] leading-relaxed text-landing-soft/75 font-tech mb-6 md:block">
              {isArabic ? "تعرّف على المصطلحات الأساسية المستخدمة في نظام المتابعة." : "A breakdown of the core terms used across the UniShark monitoring architecture."}
            </p>
            <p className="text-[12.5px] leading-snug text-landing-soft/75 font-tech mb-5 md:hidden">
              {isArabic ? "اضغط لعرض أهم المصطلحات." : "Tap for the key terms."}
            </p>
          </div>

          <details className="border border-landing-cyan/15 bg-black/40 font-tech group">
            <summary className="cursor-pointer px-4 py-3 text-[12px] font-bold text-landing-cyan flex justify-between items-center select-none hover:bg-landing-cyan/[0.04] transition-colors">
              <span className="group-open:hidden">{isArabic ? "◀ عرض المصطلحات" : "▶ SHOW GLOSSARY"}</span>
              <span className="hidden group-open:inline">{isArabic ? "▼ إخفاء المصطلحات" : "▼ HIDE GLOSSARY"}</span>
              <span className="text-[9px] text-landing-muted tracking-widest font-normal uppercase">{isArabic ? "اضغط" : "CLICK"}</span>
            </summary>
            <div className="border-t border-landing-cyan/15 p-4 flex flex-col gap-3.5 bg-black/20">
              {glossary.map((item) => (
                <div key={item.term} className="text-[12.5px] leading-relaxed text-landing-soft/80 border-b border-landing-cyan/[0.03] pb-2 last:border-0 last:pb-0">
                  <span className="text-landing-cyan font-bold block mb-0.5">{item.term}</span>
                  <span>{item.meaning}</span>
                </div>
              ))}
            </div>
          </details>
        </div>

        {/* Column 2: Responsible Use */}
        <div
          className="border border-landing-cyan/10 bg-[rgba(9,12,18,0.42)] p-6 backdrop-blur-sm flex flex-col justify-between"
        >
          <div>
            <div className="mb-2 text-[11px] tracking-[0.2em] text-landing-yellow font-bold uppercase">{isArabic ? "// الاستخدام المسؤول" : "// RESPONSIBLE USE"}</div>
            <h3 className="font-px text-[24px] text-landing-bright leading-none mb-3">{isArabic ? "حدود الاستخدام" : "Compliance & Scope"}</h3>
            <p className="hidden text-[13px] leading-relaxed text-landing-soft/75 font-tech mb-6 md:block">
              {isArabic ? "مشروع شخصي مستقل عن DULMS. استخدم بيانات حسابك فقط وتحقق دائمًا من التحديثات المهمة على البوابة الرسمية." : "Personal portfolio project. No official affiliation with DULMS. For use only with your own personal credentials. Always verify critical academic updates manually."}
            </p>
            <p className="text-[12.5px] leading-snug text-landing-soft/75 font-tech mb-5 md:hidden">
              {isArabic ? "مشروع مستقل. استخدم حسابك فقط وراجع التحديثات المهمة على البوابة الرسمية." : "Portfolio project. Verify critical updates manually."}
            </p>
          </div>
          <div className="pt-2">
            <a 
              href="/terms" 
              className="btn-secondary w-full py-2.5 text-[11px] font-bold tracking-[0.16em] text-center block"
            >
              {isArabic ? "اقرأ شروط الاستخدام" : "READ TERMS OF USE"}
            </a>
          </div>
        </div>

        {/* Column 3: About Me */}
        <div
          className="border border-landing-cyan/10 bg-[rgba(9,12,18,0.42)] p-6 backdrop-blur-sm flex flex-col justify-between"
        >
          <div>
            <div className="mb-2 text-[11px] tracking-[0.2em] text-landing-cyan font-bold uppercase">{isArabic ? "// عن المطوّر" : "// ABOUT THE BUILDER"}</div>
            <h3 className="font-px text-[24px] text-landing-bright leading-none mb-3">{isArabic ? "أحمد حرفوش" : "Ahmed Harfoush"}</h3>
            <p className="hidden text-[13px] leading-relaxed text-landing-soft/75 font-tech mb-6 md:block">
              {isArabic ? "طوّر أحمد حرفوش، طالب الذكاء الاصطناعي ومهندس المنتجات، UniShark لتسهيل متابعة البوابة الجامعية وإبراز التغييرات التي تهمّ الطلاب." : "Built by Ahmed Harfoush, an AI student and product engineer shipping practical automation. UniShark demonstrates modular monitoring pipelines, backend diff engines, and polished frontends."}
            </p>
            <p className="text-[12.5px] leading-snug text-landing-soft/75 font-tech mb-5 md:hidden">
              {isArabic ? "طوّر أحمد حرفوش هذا المشروع لتسهيل متابعة البوابة الجامعية." : "Built by Ahmed Harfoush as a practical automation project."}
            </p>
          </div>
          <div className="pt-2">
            <a 
              href="https://github.com/a1harfoush/UniShark" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="inline-flex items-center justify-center gap-1.5 border border-landing-cyan/15 bg-landing-cyan/[0.03] text-landing-cyan hover:text-landing-green hover:border-landing-green/35 font-bold transition-all w-full py-2.5 text-[11px] tracking-[0.14em]"
            >
              <span>{isArabic ? "المشروع على GitHub" : "🐙 GitHub Repository"}</span>
            </a>
          </div>
        </div>

      </div>

      {/* CTA Section */}
      <div className="relative z-10 mx-auto max-w-[1240px] px-6 pb-12 md:px-12">
        <div
          className="border border-landing-cyan/30 bg-[rgba(9,13,20,0.8)] px-6 py-4 md:px-8 md:py-6 backdrop-blur-md flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden group hover:border-landing-cyan/60 transition-colors shadow-[0_0_20px_rgba(137,221,255,0.05)]"
        >
          {/* Scanline overlay */}
          <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(transparent_50%,rgba(137,221,255,0.08)_50%)] bg-[length:100%_4px] opacity-30 group-hover:opacity-60 transition-opacity" />
          
          <div className="relative z-10 flex items-center gap-4 text-landing-cyan w-full md:w-auto">
            <span className="text-landing-cyan font-bold anim-blink text-2xl leading-none block">_</span>
            <h2 className="font-px text-[18px] md:text-[22px] leading-none anim-flicker uppercase tracking-wider [text-shadow:0_0_8px_rgba(137,221,255,0.4)]">
              {isArabic ? "جاهز لمتابعة بوابتك؟" : "Ready to stop checking manually?"}
            </h2>
          </div>
          
          <Link href="/dashboard" className="btn-primary whitespace-nowrap px-8 py-3 text-[11px] relative z-10 flex-shrink-0 w-full md:w-auto text-center !bg-landing-cyan/10 !border-landing-cyan/50 hover:!bg-landing-cyan hover:!text-black transition-all duration-300 shadow-[0_0_15px_rgba(137,221,255,0.15)] group-hover:shadow-[0_0_30px_rgba(137,221,255,0.4)]">
            {isArabic ? "افتح لوحة المتابعة" : "ENTER DASHBOARD"}
          </Link>
        </div>
      </div>

      <div className="border-t border-landing-cyan/[0.05] relative z-10 py-6 text-center text-[11px] tracking-[0.15em] text-landing-muted font-tech select-none">
        UNI_SHARK_v4.2.1 &nbsp;|&nbsp; {isArabic ? "مشروع شخصي © ٢٠٢٦" : "PORTFOLIO PROJECT © 2026"}
      </div>
    </footer>
  );
}


